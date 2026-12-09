
/**
 * AROICON 2026
 * Central OTP Configuration
 *
 * Keep all OTP-related limits and durations here.
 */

// ============================================================
// OTP GENERATION
// ============================================================

export const OTP_LENGTH = 6;

export const OTP_EXPIRY_MINUTES = 10;

export const OTP_EXPIRY_MS =
  OTP_EXPIRY_MINUTES * 60 * 1000;

// ============================================================
// OTP VERIFICATION
// ============================================================

export const OTP_MAX_ATTEMPTS = 5;

// ============================================================
// OTP RESEND
// ============================================================

// Minimum wait time between OTP requests.
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export const OTP_RESEND_COOLDOWN_MS =
  OTP_RESEND_COOLDOWN_SECONDS * 1000;

// Maximum additional OTP sends after the initial send.
export const OTP_MAX_RESENDS = 3;

// ============================================================
// OTP REQUEST RATE LIMIT
// ============================================================

// Maximum OTP requests for one identifier within the window.
export const OTP_MAX_REQUESTS_PER_WINDOW = 5;

export const OTP_REQUEST_WINDOW_MINUTES = 60;

export const OTP_REQUEST_WINDOW_MS =
  OTP_REQUEST_WINDOW_MINUTES * 60 * 1000;

// ============================================================
// OTP DELIVERY
// ============================================================

export const OTP_DELIVERY_TIMEOUT_MS = 15_000;

// ============================================================
// OTP VALIDATION
// ============================================================

export const OTP_REGEX = /^\d{6}$/;

// ============================================================
// CONFIGURATION OBJECT
// ============================================================

export const OTP_CONFIG = {
  length: OTP_LENGTH,
  expiryMinutes: OTP_EXPIRY_MINUTES,
  expiryMs: OTP_EXPIRY_MS,

  maxAttempts: OTP_MAX_ATTEMPTS,

  resendCooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
  resendCooldownMs: OTP_RESEND_COOLDOWN_MS,
  maxResends: OTP_MAX_RESENDS,

  maxRequestsPerWindow: OTP_MAX_REQUESTS_PER_WINDOW,
  requestWindowMinutes: OTP_REQUEST_WINDOW_MINUTES,
  requestWindowMs: OTP_REQUEST_WINDOW_MS,

  deliveryTimeoutMs: OTP_DELIVERY_TIMEOUT_MS,
} as const;
