
import type { CertificateKey } from "@/lib/config/certificates";

// =========================================================
// AUTHENTICATION
// =========================================================

export type OtpChannel = "email" | "mobile";

export interface SendEmailOtpPayload {
  email: string;
}

export interface SendMobileOtpPayload {
  countryCode: string;
  nationalNumber: string;
}

export interface VerifyOtpPayload {
  channel: OtpChannel;
  identifier: string;
  otp: string;
}

export interface VerifyOtpResponse {
  token: string;
  delegateId: string;
}

// =========================================================
// DELEGATE PROFILE
// =========================================================

export interface DelegateCertificate {
  key: CertificateKey;
  isDownloaded: boolean;
  downloadedAt?: string | null;
  downloadCount: number;
}

export interface DelegateProfile {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  certificates: DelegateCertificate[];
  createdAt: string;
}

// =========================================================
// AUTH STORE
// =========================================================

export interface DelegateAuthState {
  delegate: DelegateProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface DelegateAuthActions {
  setAuth: (token: string, delegate: DelegateProfile) => void;
  setDelegate: (delegate: DelegateProfile) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

export type DelegateAuthStore = DelegateAuthState & DelegateAuthActions;
