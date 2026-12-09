import type { CertificateKey } from "@/lib/config/certificates";

// ============================================================
// TYPES
// ============================================================

export type CertificateLayout = "appreciation" | "presentation";

export interface CertificateTemplateConfig {
  fileName: string;
  layout: CertificateLayout;
}

// ============================================================
// CERTIFICATE PDF TEMPLATES
// ============================================================

export const CERTIFICATE_TEMPLATES: Record<
  CertificateKey,
  CertificateTemplateConfig
> = {
  adcoFaculty: {
    fileName: "adcoFaculty.pdf",
    layout: "appreciation",
  },

  adcoDelegate: {
    fileName: "adcoDelegate.pdf",
    layout: "appreciation",
  },

  oralPosterJudge: {
    fileName: "oralPosterJudge.pdf",
    layout: "appreciation",
  },

  // profferedPaperSession: {
  //   fileName: "profferedPaperSession.pdf",
  //   layout: "presentation",
  // },

  breastContouringFaculty: {
    fileName: "breastContouringFaculty.pdf",
    layout: "appreciation",
  },

  breastContouringDelegate: {
    fileName: "breastContouringDelegate.pdf",
    layout: "appreciation",
  },

  yrofSharkTank: {
    fileName: "yrofSharkTank.pdf",
    layout: "presentation",
  },

  nationalQuiz: {
    fileName: "nationalQuiz.pdf",
    layout: "appreciation",
  },

  facultyParticipation: {
    fileName: "facultyParticipation.pdf",
    layout: "appreciation",
  },

  delegateParticipation: {
    fileName: "delegateParticipation.pdf",
    layout: "appreciation",
  },

  posterProfferedPaper: {
    fileName: "posterProfferedPaper.pdf",
    layout: "presentation",
  },

  oralProfferedPaper: {
    fileName: "oralProfferedPaper.pdf",
    layout: "presentation",
  },
};

// ============================================================
// CERTIFICATE TEXT POSITIONING
// ============================================================

// Coordinates are PDF points measured from the bottom-left corner.
// These positions move the recipient name above the printed name line.

export const CERTIFICATE_TEXT_LAYOUTS = {
  appreciation: {
    name: {
      centerX: 430,
      y: 318,
      maxWidth: 480,
      fontSize: 30,
      minFontSize: 18,
    },
  },

  presentation: {
    name: {
      centerX: 430,
      y: 340,
      maxWidth: 480,
      fontSize: 30,
      minFontSize: 18,
    },

    // Paper title is drawn on the baseline of the "Titled" label that is
    // already printed in the template. startX = right edge of that label
    // (plus a small gap); rightX = right end of the printed line.
    // Run scripts/find-titled-label.mjs on your template to confirm these.
    paperTitle: {
      startX: 141,
      rightX: 790,
      firstLineY: 282,
      lineSpacing: 30,
      fontSize: 15,
      minFontSize: 10,
    },
  },
} as const;
