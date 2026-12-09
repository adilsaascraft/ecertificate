
import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  PDFDocument,
  StandardFonts,
  type PDFFont,
} from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

import { connectToDatabase } from "@/lib/db/mongodb";
import { getAuthenticatedDelegate } from "@/lib/helpers/auth";
import { apiError } from "@/lib/helpers/api-response";

import Delegate from "@/models/delegate.model";

import {
  getCertificateByKey,
  type CertificateKey,
} from "@/lib/config/certificates";

import {
  CERTIFICATE_TEMPLATES,
  CERTIFICATE_TEXT_LAYOUTS,
  type CertificateLayout,
} from "@/lib/config/certificate-templates";


// =========================================================
// TYPES
// =========================================================

interface RouteContext {
  params: Promise<{
    certificateKey: string;
  }>;
}

interface CertificateRecord {
  isEligible?: boolean;
  data?: {
    paperTitle?: string;
  };
}

interface TextPosition {
  centerX: number;
  y: number;
  maxWidth: number;
  fontSize: number;
  minFontSize: number;
}

// =========================================================
// PDF HELPERS
// =========================================================

/**
 * Fits text into a specified width by reducing font size.
 */
function getFittedFontSize(
  text: string,
  font: PDFFont,
  maxWidth: number,
  initialSize: number,
  minimumSize: number,
): number {
  let fontSize = initialSize;

  while (
    fontSize > minimumSize &&
    font.widthOfTextAtSize(text, fontSize) > maxWidth
  ) {
    fontSize -= 0.5;
  }

  if (font.widthOfTextAtSize(text, fontSize) > maxWidth) {
    throw new Error("Certificate text exceeds available width.");
  }

  return fontSize;
}

/**
 * Draws centered text with automatic font-size adjustment.
 */
function drawCenteredText(
  page: ReturnType<PDFDocument["getPages"]>[number],
  text: string,
  font: PDFFont,
  position: TextPosition,
): void {
  const fontSize = getFittedFontSize(
    text,
    font,
    position.maxWidth,
    position.fontSize,
    position.minFontSize,
  );

  const textWidth = font.widthOfTextAtSize(text, fontSize);

  page.drawText(text, {
    x: position.centerX - textWidth / 2,
    y: position.y,
    size: fontSize,
    font,
  });
}

/**
 * Wraps a long paper title into centered lines.
 */
function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const candidate = currentLine
      ? `${currentLine} ${word}`
      : word;

    if (
      font.widthOfTextAtSize(candidate, fontSize) <= maxWidth
    ) {
      currentLine = candidate;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
      throw new Error("A word in the certificate title is too long.");
    }

    currentLine = word;
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

/**
 * Draws the delegate's name.
 */
function drawDelegateName(
  page: ReturnType<PDFDocument["getPages"]>[number],
  name: string,
  font: PDFFont,
  layout: CertificateLayout,
): void {
  const position = CERTIFICATE_TEXT_LAYOUTS[layout].name;

  drawCenteredText(page, name, font, position);
}

/**
 * Draws the paper title on the same baseline as the "Titled" label that is
 * already printed in the template PDF. This function never draws "Titled".
 *
 * The title starts at the label's right edge (startX). If it does not fit on
 * one line it wraps to a second line that is aligned with startX.
 */
function drawPaperTitle(
  page: ReturnType<PDFDocument["getPages"]>[number],
  paperTitle: string,
  font: PDFFont,
): void {
  const position =
    CERTIFICATE_TEXT_LAYOUTS.presentation.paperTitle;

  const title = paperTitle.trim();
  const maxWidth = position.rightX - position.startX;

  let fontSize: number = position.fontSize;
  let lines = wrapText(title, font, fontSize, maxWidth);

  // Reduce font size only when the title would need more than two lines.
  while (lines.length > 2 && fontSize > position.minFontSize) {
    fontSize -= 0.5;
    lines = wrapText(title, font, fontSize, maxWidth);
  }

  if (lines.length > 2) {
    throw new Error(
      "Paper title is too long to fit on the certificate.",
    );
  }

  // Line 1 shares the baseline of the printed "Titled" label.
  // Line 2 (if any) sits below it, aligned with the title's start X.
  // Keep both title lines at exactly the same horizontal position.
const titleStartX = position.startX;

lines.forEach((line, index) => {
  page.drawText(line.trim(), {
    x: titleStartX,
    y: position.firstLineY - index * position.lineSpacing,
    size: fontSize,
    font,
  });
});
}


// =========================================================
// PDF GENERATION
// =========================================================

async function generateCertificatePDF(input: {
  templatePath: string;
  name: string;
  paperTitle?: string;
  layout: CertificateLayout;
}): Promise<Uint8Array> {
  const templateBytes = await readFile(input.templatePath);

  const pdfDocument = await PDFDocument.load(templateBytes, {
    updateMetadata: false,
  });

  const pages = pdfDocument.getPages();

  if (pages.length !== 1) {
    throw new Error(
      "Certificate template must contain exactly one page.",
    );
  }

  const page = pages[0];

  // Embed Cinzel SemiBold for the recipient name.
  // Place the font at: private/fonts/Cinzel-SemiBold.ttf
  pdfDocument.registerFontkit(fontkit);

  const cinzelFontBytes = await readFile(
    path.join(process.cwd(), "private", "fonts", "Cinzel-SemiBold.ttf"),
  );

  const nameFont = await pdfDocument.embedFont(cinzelFontBytes, {
    subset: true,
  });

  // Keep certificate body typography clean and highly readable.
  const titleFont = await pdfDocument.embedFont(
  StandardFonts.HelveticaBold,
);


  drawDelegateName(
    page,
    input.name.trim(),
    nameFont,
    input.layout,
  );

  if (input.paperTitle) {
    if (input.layout !== "presentation") {
      throw new Error(
        "This certificate template does not support a paper title.",
      );
    }

    drawPaperTitle(
      page,
      input.paperTitle.trim(),
      titleFont,
    );
  }

  return pdfDocument.save();
}

// =========================================================
// DOWNLOAD ROUTE
// =========================================================

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    // 1. Authenticate delegate.
    const authenticatedDelegate =
      getAuthenticatedDelegate(request);

    if (!authenticatedDelegate) {
      return apiError("Unauthorized. Please login again.", {
        status: 401,
      });
    }

    // 2. Get certificate key.
    const { certificateKey } = await context.params;

    const certificate = getCertificateByKey(certificateKey);

    if (!certificate) {
      return apiError("Certificate not found.", {
        status: 404,
      });
    }

    const key = certificate.key as CertificateKey;
    const template = CERTIFICATE_TEMPLATES[key];

    if (!template) {
      return apiError(
        "Certificate template is not configured.",
        { status: 500 },
      );
    }

    // 3. Connect to database.
    await connectToDatabase();

    // 4. Find delegate and certificate eligibility.
    const delegate = await Delegate.findById(
      authenticatedDelegate.delegateId,
    ).select("name certificates");

    if (!delegate) {
      return apiError("Delegate account not found.", {
        status: 404,
      });
    }

    const certificateRecords = delegate.certificates as
      | Map<string, CertificateRecord>
      | undefined;

    const certificateRecord =
      certificateRecords?.get(key);

    if (!certificateRecord?.isEligible) {
      return apiError(
        "You are not eligible to download this certificate.",
        { status: 403 },
      );
    }

    // 5. Validate required paper title.
    const paperTitle =
      certificateRecord.data?.paperTitle?.trim();

    if (
      certificate.requiresPaperTitle &&
      !paperTitle
    ) {
      return apiError(
        "The required paper title is not available for this certificate. Please contact the organizer.",
        { status: 422 },
      );
    }

    // 6. Load private template.
    const templatePath = path.join(
      process.cwd(),
      "private",
      "certificates",
      template.fileName,
    );

    // 7. Generate personalized PDF.
    const pdfBytes = await generateCertificatePDF({
      templatePath,
      name: delegate.name,
      paperTitle: certificate.requiresPaperTitle
        ? paperTitle
        : undefined,
      layout: template.layout,
    });

    // 8. Update download tracking only after PDF generation.
    const downloadedAt = new Date();

    const certificatePath = `certificates.${key}`;

    
const trackingUpdate = await Delegate.updateOne(
  {
    _id: delegate._id,
    [`${certificatePath}.isEligible`]: true,
  },
  [
    {
      $set: {
        [`${certificatePath}.isDownloaded`]: true,

        [`${certificatePath}.downloadCount`]: {
          $add: [
            {
              $ifNull: [
                `$${certificatePath}.downloadCount`,
                0,
              ],
            },
            1,
          ],
        },

        [`${certificatePath}.firstDownloadedAt`]: {
          $ifNull: [
            `$${certificatePath}.firstDownloadedAt`,
            downloadedAt,
          ],
        },

        [`${certificatePath}.lastDownloadedAt`]: downloadedAt,

        [`${certificatePath}.downloadHistory`]: {
          $concatArrays: [
            {
              $ifNull: [
                `$${certificatePath}.downloadHistory`,
                [],
              ],
            },
            [{ downloadedAt }],
          ],
        },
      },
    },
  ],
  {
    updatePipeline: true,
  },
);


    if (trackingUpdate.modifiedCount !== 1) {
      return apiError(
        "Certificate eligibility changed. Please try again.",
        { status: 403 },
      );
    }

    // 9. Return generated PDF.
    const safeFileName = `AROICON-2026-${key}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Content-Length": String(pdfBytes.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[CERTIFICATE_DOWNLOAD_ERROR]", error);

    return apiError(
      "Unable to generate your certificate. Please try again later.",
      { status: 500 },
    );
  }
}
