
import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import type { CertificateConfig } from "@/lib/config/certificates";
import {connectToDatabase} from "@/lib/db/mongodb";
import { apiError, apiSuccess } from "@/lib/helpers/api-response";
import { isAdminAuthenticated } from "@/lib/helpers/admin-auth";

import Delegate from "@/models/delegate.model";

import {
  CERTIFICATES,
  getCertificateByKey,
} from "@/lib/config/certificates";


interface RouteContext {
  params: Promise<{
    delegateId: string;
  }>;
}

const certificateUpdateSchema = z
  .object({
    isEligible: z.boolean(),
    paperTitle: z.string().trim().max(500).optional(),
  })
  .strict();

const updateCertificatesSchema = z
  .object({
    certificates: z.record(
      z.string(),
      certificateUpdateSchema,
    ),
  })
  .strict()
  .refine(
    (data) => Object.keys(data.certificates).length > 0,
    {
      message: "At least one certificate is required.",
    },
  );

type CertificateRecord = {
  isEligible: boolean;
  data: {
    paperTitle?: string;
  };
  isDownloaded: boolean;
  downloadCount: number;
  firstDownloadedAt: Date | null;
  lastDownloadedAt: Date | null;
  downloadHistory: Array<{
    downloadedAt: Date;
  }>;
};

// =========================================================
// HELPERS
// =========================================================

async function getDelegateId(context: RouteContext) {
  const { delegateId } = await context.params;

  if (!mongoose.Types.ObjectId.isValid(delegateId)) {
    return null;
  }

  return delegateId;
}

function getCertificateRecords(
  certificates:
    | Map<string, CertificateRecord>
    | Record<string, CertificateRecord>
    | undefined,
): Record<string, CertificateRecord> {
  if (!certificates) {
    return {};
  }

  if (certificates instanceof Map) {
    return Object.fromEntries(certificates.entries());
  }

  return certificates;
}

function formatCertificates(
  certificates:
    | Map<string, CertificateRecord>
    | Record<string, CertificateRecord>
    | undefined,
) {
  const records = getCertificateRecords(certificates);

  return CERTIFICATES.map((certificate: CertificateConfig) => {
    const record = records[certificate.key];

    return {
      key: certificate.key,
      name: certificate.name,
      description: certificate.description,
      requiresPaperTitle: certificate.requiresPaperTitle,
      titleLabel: certificate.titleLabel ?? null,
      titlePlaceholder: certificate.titlePlaceholder ?? null,

      isEligible: record?.isEligible ?? false,
      paperTitle: record?.data?.paperTitle ?? "",

      isDownloaded: record?.isDownloaded ?? false,
      downloadCount: record?.downloadCount ?? 0,
      firstDownloadedAt: record?.firstDownloadedAt ?? null,
      lastDownloadedAt: record?.lastDownloadedAt ?? null,
    };
  });
}

function getValidationErrors(error: z.ZodError) {
  return error.issues.reduce<Record<string, string[]>>(
    (result, issue) => {
      const field = issue.path.join(".") || "general";

      result[field] ??= [];
      result[field].push(issue.message);

      return result;
    },
    {},
  );
}

// =========================================================
// GET - FETCH DELEGATE CERTIFICATES
// =========================================================

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized access.", {
        status: 401,
      });
    }

    const delegateId = await getDelegateId(context);

    if (!delegateId) {
      return apiError("Invalid delegate ID.", {
        status: 400,
      });
    }

    await connectToDatabase();

    const delegate = await Delegate.findById(delegateId)
      .select("name email certificates")
      .exec();

    if (!delegate) {
      return apiError("Delegate not found.", {
        status: 404,
      });
    }

    const certificates = formatCertificates(
      delegate.certificates as
        | Map<string, CertificateRecord>
        | Record<string, CertificateRecord>
        | undefined,
    );

    return apiSuccess(
      {
        delegate: {
          id: String(delegate._id),
          name: delegate.name,
          email: delegate.email,
        },
        certificates,
        summary: {
          total: certificates.length,
          eligible: certificates.filter(
            (certificate) => certificate.isEligible,
          ).length,
          downloaded: certificates.filter(
            (certificate) => certificate.isDownloaded,
          ).length,
          totalDownloads: certificates.reduce(
            (total, certificate) =>
              total + certificate.downloadCount,
            0,
          ),
        },
      },
      {
        message: "Delegate certificates fetched successfully.",
      },
    );
  } catch (error) {
    console.error("Admin get delegate certificates error:", error);

    return apiError("Unable to fetch delegate certificates.", {
      status: 500,
    });
  }
}

// =========================================================
// PUT - UPDATE DELEGATE CERTIFICATES
// =========================================================

export async function PUT(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized access.", {
        status: 401,
      });
    }

    const delegateId = await getDelegateId(context);

    if (!delegateId) {
      return apiError("Invalid delegate ID.", {
        status: 400,
      });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return apiError("Invalid JSON request body.", {
        status: 400,
      });
    }

    const validation = updateCertificatesSchema.safeParse(body);

    if (!validation.success) {
      return apiError("Please check the submitted certificate details.", {
        status: 422,
        errors: getValidationErrors(validation.error),
      });
    }

    await connectToDatabase();

    const delegate = await Delegate.findById(delegateId).exec();

    if (!delegate) {
      return apiError("Delegate not found.", {
        status: 404,
      });
    }

    const certificateEntries = Object.entries(
      validation.data.certificates,
    );

    // -----------------------------------------------------
    // VALIDATE ALL CERTIFICATE KEYS AND PAPER TITLES
    // -----------------------------------------------------

    for (const [key, certificateInput] of certificateEntries) {
      const certificate = getCertificateByKey(key);

      if (!certificate) {
        return apiError(`Invalid certificate key: ${key}`, {
          status: 422,
        });
      }

      if (
        certificateInput.isEligible &&
        certificate.requiresPaperTitle
      ) {
        const existingRecord = delegate.certificates?.get(key);

        const paperTitle =
          certificateInput.paperTitle ??
          existingRecord?.data?.paperTitle;

        if (!paperTitle?.trim()) {
          return apiError(
            `${certificate.name} requires a paper title.`,
            { status: 422 },
          );
        }
      }
    }

    // -----------------------------------------------------
    // UPDATE CERTIFICATE RECORDS
    // -----------------------------------------------------

    if (!delegate.certificates) {
      delegate.certificates = new Map();
    }

    const certificates = delegate.certificates;

    for (const [key, certificateInput] of certificateEntries) {
      const existingRecord = certificates.get(key);

      if (existingRecord) {
        // Preserve existing download tracking and history.
        existingRecord.isEligible = certificateInput.isEligible;

        if (certificateInput.paperTitle !== undefined) {
          existingRecord.data = {
            ...existingRecord.data,
            paperTitle: certificateInput.paperTitle,
          };
        }

        certificates.set(key, existingRecord);
      } else {
        // Create a new certificate record.
        certificates.set(key, {
          isEligible: certificateInput.isEligible,
          data: {
            paperTitle: certificateInput.paperTitle ?? "",
          },
          isDownloaded: false,
          downloadCount: 0,
          firstDownloadedAt: null,
          lastDownloadedAt: null,
          downloadHistory: [],
        });
      }
    }

    delegate.markModified("certificates");

    await delegate.save();

    // -----------------------------------------------------
    // RESPONSE
    // -----------------------------------------------------

    const updatedCertificates = formatCertificates(
      delegate.certificates as
        | Map<string, CertificateRecord>
        | Record<string, CertificateRecord>
        | undefined,
    );

    return apiSuccess(
      {
        delegate: {
          id: String(delegate._id),
          name: delegate.name,
          email: delegate.email,
        },
        certificates: updatedCertificates,
        summary: {
          total: updatedCertificates.length,
          eligible: updatedCertificates.filter(
            (certificate) => certificate.isEligible,
          ).length,
          downloaded: updatedCertificates.filter(
            (certificate) => certificate.isDownloaded,
          ).length,
          totalDownloads: updatedCertificates.reduce(
            (total, certificate) =>
              total + certificate.downloadCount,
            0,
          ),
        },
      },
      {
        message: "Delegate certificates updated successfully.",
      },
    );
  } catch (error) {
    console.error("Admin update delegate certificates error:", error);

    return apiError("Unable to update delegate certificates.", {
      status: 500,
    });
  }
}
