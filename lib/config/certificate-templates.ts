
import type { CertificateKey } from "@/lib/config/certificates";

// ============================================================
// TYPES
// ============================================================

export type CertificateLayout = "appreciation" | "presentation";

export interface CertificateNamePosition {
  centerX: number;
  y: number;
  maxWidth: number;
  fontSize: number;
  minFontSize: number;
}

export interface CertificatePaperTitlePosition {
  startX: number;
  rightX: number;
  firstLineY: number;
  lineSpacing: number;
  fontSize: number;
  minFontSize: number;
}

export interface CertificateTemplateConfig {
  fileName: string;
  layout: CertificateLayout;
  name: CertificateNamePosition;
  paperTitle?: CertificatePaperTitlePosition;
}

// ============================================================
// DEFAULT POSITIONING
// ============================================================

const APPRECIATION_NAME: CertificateNamePosition = {
  centerX: 430,
  y: 318,
  maxWidth: 480,
  fontSize: 30,
  minFontSize: 18,
};

const PRESENTATION_NAME: CertificateNamePosition = {
  centerX: 430,
  y: 340,
  maxWidth: 480,
  fontSize: 30,
  minFontSize: 18,
};

const PRESENTATION_PAPER_TITLE: CertificatePaperTitlePosition = {
  startX: 141,
  rightX: 790,
  firstLineY: 282,
  lineSpacing: 30,
  fontSize: 15,
  minFontSize: 10,
};

// ============================================================
// CERTIFICATE PDF TEMPLATES — 16 CERTIFICATES
// ============================================================

export const CERTIFICATE_TEMPLATES: Record<
  CertificateKey,
  CertificateTemplateConfig
> = {
  adcoFaculty: {
    fileName: "adcoFaculty.pdf",
    layout: "appreciation",
    name: {
      centerX: 430,
      y: 332,
      maxWidth: 480,
      fontSize: 30,
      minFontSize: 18,
    },
  },

  adcoDelegate: {
    fileName: "adcoDelegate.pdf",
    layout: "appreciation",
    name: {
      centerX: 430,
      y: 332,
      maxWidth: 480,
      fontSize: 30,
      minFontSize: 18,
    },
  },

  oralPosterJudge: {
    fileName: "oralPosterJudge.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  breastContouringFaculty: {
    fileName: "breastContouringFaculty.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  breastContouringDelegate: {
    fileName: "breastContouringDelegate.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  yrofSharkTank: {
    fileName: "yrofSharkTank.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  nationalQuiz: {
    fileName: "nationalQuiz.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  facultyParticipation: {
    fileName: "facultyParticipation.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  delegateParticipation: {
    fileName: "delegateParticipation.pdf",
    layout: "appreciation",
    name: { ...APPRECIATION_NAME },
  },

  posterProfferedPaper: {
    fileName: "posterProfferedPaper.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },

  oralProfferedPaper: {
    fileName: "oralProfferedPaper.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },

  bestProfferedPaperMembers4050: {
    fileName: "bestProfferedPaperMembers4050.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },

  bestProfferedPaperMembersUnder40: {
    fileName: "bestProfferedPaperMembersUnder40.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },

  drKTBhowmikYoungDoctorAward: {
    fileName: "drKTBhowmikYoungDoctorAward.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },

  drMCPantDrMSGujralGoldMedal: {
    fileName: "drMCPantDrMSGujralGoldMedal.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },

  goldMedalMedicalPhysicsUnder40: {
    fileName: "goldMedalMedicalPhysicsUnder40.pdf",
    layout: "presentation",
    name: { ...PRESENTATION_NAME },
    paperTitle: { ...PRESENTATION_PAPER_TITLE },
  },
};
