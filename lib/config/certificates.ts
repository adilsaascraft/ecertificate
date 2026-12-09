
/**
 * AROICON 2026
 * Central Certificate Configuration
 *
 * Add new certificate categories here.
 * Do not hardcode certificate names in API routes,
 * frontend components, CSV import or download services.
 */

// ============================================================
// TYPES
// ============================================================

export interface CertificateConfig {
  key: string;
  name: string;
  description: string;
  requiresPaperTitle: boolean;
  titleLabel?: string;
  titlePlaceholder?: string;
}

// ============================================================
// CERTIFICATE CATEGORIES
// ============================================================

export const CERTIFICATES = [
  {
    key: "adcoFaculty",
    name: "Faculty - AROI (ICRO) - ADCO Pre-Conference Workshop",
    description: "Faculty certificate for the ADCO Pre-Conference Workshop.",
    requiresPaperTitle: false,
  },
  {
    key: "adcoDelegate",
    name: "Delegate - AROI (ICRO) - ADCO Pre-Conference Workshop",
    description: "Delegate certificate for the ADCO Pre-Conference Workshop.",
    requiresPaperTitle: false,
  },
  {
    key: "oralPosterJudge",
    name: "Judge - Oral & Poster",
    description: "Certificate for serving as an Oral and Poster Judge.",
    requiresPaperTitle: false,
  },
  // {
  //   key: "profferedPaperSession",
  //   name: "Proffered Paper Session",
  //   description: "Certificate for participation in the Proffered Paper Session.",
  //   requiresPaperTitle: true,
  //   titleLabel: "Paper Title",
  //   titlePlaceholder: "Enter the proffered paper title",
  // },
  {
    key: "breastContouringFaculty",
    name: "Faculty - Breast Contoring Workshop",
    description: "Faculty certificate for the Breast Contoring Workshop.",
    requiresPaperTitle: false,
  },
  {
    key: "breastContouringDelegate",
    name: "Delegate - Breast Contoring Workshop",
    description: "Delegate certificate for the Breast Contoring Workshop.",
    requiresPaperTitle: false,
  },
  {
    key: "yrofSharkTank",
    name: "Participated and Pitched in YROF 2026 Shark Tank Session",
    description: "Certificate for participation and pitching in the YROF Shark Tank Session.",
    requiresPaperTitle: true,
    titleLabel: "Project / Pitch Title",
    titlePlaceholder: "Enter the project or pitch title",
  },
  {
    key: "nationalQuiz",
    name: "Participated in AROICON 2026 National Quiz Competition",
    description: "Certificate for participation in the National Quiz Competition.",
    requiresPaperTitle: false,
  },
  {
    key: "facultyParticipation",
    name: "Faculty Participation",
    description: "Certificate for faculty participation at AROICON 2026.",
    requiresPaperTitle: false,
  },
  {
    key: "delegateParticipation",
    name: "Delegate Participation",
    description: "Certificate for delegate participation at AROICON 2026.",
    requiresPaperTitle: false,
  },
  {
    key: "posterProfferedPaper",
    name: "Presented Poster Proffered Paper",
    description: "Certificate for presenting a poster proffered paper.",
    requiresPaperTitle: true,
    titleLabel: "Poster Title",
    titlePlaceholder: "Enter the poster title",
  },
  {
    key: "oralProfferedPaper",
    name: "Presented Oral Proffered Paper",
    description: "Certificate for presenting an oral proffered paper.",
    requiresPaperTitle: true,
    titleLabel: "Paper Title",
    titlePlaceholder: "Enter the paper title",
  },
] as const satisfies readonly CertificateConfig[];

// ============================================================
// DERIVED TYPES
// ============================================================

export type CertificateKey =
  (typeof CERTIFICATES)[number]["key"];

export const CERTIFICATE_COUNT_EXPECTED = 12;

export const CURRENT_CERTIFICATE_COUNT = CERTIFICATES.length;

// ============================================================
// LOOKUP HELPERS
// ============================================================

/**
 * Find a certificate configuration by its stable key.
 */
export function getCertificateByKey(key: string) {
  return CERTIFICATES.find((certificate) => certificate.key === key);
}

/**
 * Check whether a certificate requires a paper/project title.
 */
export function certificateRequiresTitle(key: string): boolean {
  return getCertificateByKey(key)?.requiresPaperTitle ?? false;
}

/**
 * Return all certificates requiring a title.
 */
export function getCertificatesRequiringTitle() {
  return CERTIFICATES.filter(
    (certificate) => certificate.requiresPaperTitle
  );
}

/**
 * Return all certificates that do not require a title.
 */
export function getCertificatesWithoutTitle() {
  return CERTIFICATES.filter(
    (certificate) => !certificate.requiresPaperTitle
  );
}
