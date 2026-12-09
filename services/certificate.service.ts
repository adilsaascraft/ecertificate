
import { api, downloadFile } from "@/services/api";

import type { CertificateKey } from "@/lib/config/certificates";
import { CERTIFICATE_TEMPLATES } from "@/lib/config/certificate-templates";

import type { CertificateListResponse } from "@/types/certificate.types";

// =========================================================
// GET ELIGIBLE CERTIFICATES
// =========================================================

export async function getCertificates(): Promise<CertificateListResponse> {
  return api.get<CertificateListResponse>("/api/certificates");
}

// =========================================================
// DOWNLOAD CERTIFICATE
// =========================================================

export async function downloadCertificate(
  certificateKey: CertificateKey
): Promise<void> {
  const template = CERTIFICATE_TEMPLATES[certificateKey];

  if (!template) {
    throw new Error("Invalid certificate type.");
  }

  await downloadFile(
    `/api/certificates/${certificateKey}/download`,
    template.fileName
  );
}

// =========================================================
// CERTIFICATE SERVICE
// =========================================================

export const certificateService = {
  getCertificates,
  downloadCertificate,
};
