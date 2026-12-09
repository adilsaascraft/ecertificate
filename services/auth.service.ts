
import { api, removeAccessToken, setAccessToken } from "@/services/api";

import type {
  SendEmailOtpPayload,
  SendMobileOtpPayload,
  VerifyOtpPayload,
  VerifyOtpResponse,
  DelegateProfile,
} from "@/types/auth.types";

// =========================================================
// SEND EMAIL OTP
// =========================================================

export async function sendEmailOtp(
  payload: SendEmailOtpPayload
): Promise<null> {
  return api.post<null>("/api/auth/send-otp/email", payload, {
    requiresAuth: false,
  });
}

// =========================================================
// SEND MOBILE OTP
// =========================================================

export async function sendMobileOtp(
  payload: SendMobileOtpPayload
): Promise<null> {
  return api.post<null>("/api/auth/send-otp/mobile", payload, {
    requiresAuth: false,
  });
}

// =========================================================
// VERIFY OTP
// =========================================================

export async function verifyOtp(
  payload: VerifyOtpPayload
): Promise<VerifyOtpResponse> {
  const response = await api.post<VerifyOtpResponse>(
    "/api/auth/verify-otp",
    payload,
    {
      requiresAuth: false,
    }
  );

  if (response.token) {
    setAccessToken(response.token);
  }

  return response;
}

// =========================================================
// GET AUTHENTICATED DELEGATE
// =========================================================

export async function getCurrentDelegate(): Promise<DelegateProfile> {
  return api.get<DelegateProfile>("/api/auth/me");
}

// =========================================================
// LOGOUT
// =========================================================

export function logout(): void {
  removeAccessToken();
}

// =========================================================
// AUTH SERVICE
// =========================================================

export const authService = {
  sendEmailOtp,
  sendMobileOtp,
  verifyOtp,
  getCurrentDelegate,
  logout,
};
