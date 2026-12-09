
import type { CertificateKey } from "@/lib/config/certificates";

// =========================================================
// CERTIFICATE CONFIGURATION
// =========================================================

export interface CertificateInfo {
  key: CertificateKey;
  name: string;
  description: string;
  requiresPaperTitle: boolean;
  titleLabel?: string;
  titlePlaceholder?: string;
}

// =========================================================
// DELEGATE CERTIFICATES
// =========================================================

export interface CertificateRecord {
  key: CertificateKey;
  isEligible: boolean;
  isDownloaded: boolean;
  downloadCount: number;
  firstDownloadedAt: string | null;
  lastDownloadedAt: string | null;
  data: {
    paperTitle?: string;
  };
}

// =========================================================
// CERTIFICATE LIST
// =========================================================

export interface EligibleCertificate extends CertificateInfo {
  isDownloaded: boolean;
  downloadCount: number;
  lastDownloadedAt: string | null;
}

export interface CertificateListResponse {
  certificates: EligibleCertificate[];
  total: number;
  eligibleCount: number;
  downloadedCount: number;
}

// =========================================================
// CERTIFICATE DOWNLOAD
// =========================================================

export interface CertificateDownloadResponse {
  success: boolean;
  message: string;
  fileName: string;
}

// =========================================================
// ADMIN CERTIFICATE STATISTICS
// =========================================================

export interface CertificateStatistics {
  key: CertificateKey;
  name: string;
  eligibleDelegates: number;
  downloadedDelegates: number;
  totalDownloads: number;
}

export interface CertificateOverviewStats {
  totalDelegates: number;
  totalCertificateTypes: number;
  totalEligibleCertificates: number;
  totalDownloadedCertificates: number;
  totalDownloads: number;
}
