
import "server-only";

import {
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import {
  OTP_LENGTH,
  OTP_EXPIRY_MS,
  OTP_REGEX,
} from "@/lib/config/otp";

// ============================================================
// SECRET
// ============================================================

function getOTPSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET must be configured with at least 32 characters."
    );
  }

  return secret;
}

// ============================================================
// GENERATE OTP
// ============================================================

/**
 * Generates a cryptographically secure OTP.
 * Leading zeroes are preserved.
 */
export function generateOTP(): string {
  return randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, "0");
}

// ============================================================
// GENERATE OTP EXPIRY
// ============================================================

/**
 * Returns the OTP expiry timestamp.
 */
export function generateOTPExpiry(
  from: Date = new Date()
): Date {
  if (Number.isNaN(from.getTime())) {
    throw new Error("Invalid OTP creation date.");
  }

  return new Date(from.getTime() + OTP_EXPIRY_MS);
}

// ============================================================
// HASH OTP
// ============================================================

/**
 * Creates an HMAC-SHA256 hash bound to the identifier.
 *
 * Store the hash, never the original OTP.
 */
export function hashOTP(
  otp: string,
  identifier: string
): string {
  if (!OTP_REGEX.test(otp)) {
    throw new Error("Invalid OTP format.");
  }

  if (
    typeof identifier !== "string" ||
    !identifier.trim()
  ) {
    throw new Error("OTP identifier is required.");
  }

  const normalizedIdentifier = identifier.trim().toLowerCase();

  return createHmac("sha256", getOTPSecret())
    .update(
      `AROICON-2026:OTP:${normalizedIdentifier}:${otp}`
    )
    .digest("hex");
}

// ============================================================
// VERIFY OTP HASH
// ============================================================

/**
 * Verifies a submitted OTP using constant-time comparison.
 */
export function verifyOTPHash(
  submittedOTP: string,
  storedHash: string,
  identifier: string
): boolean {
  if (
    typeof submittedOTP !== "string" ||
    !OTP_REGEX.test(submittedOTP)
  ) {
    return false;
  }

  if (
    typeof storedHash !== "string" ||
    !/^[a-f0-9]{64}$/i.test(storedHash)
  ) {
    return false;
  }

  const submittedHash = hashOTP(
    submittedOTP,
    identifier
  );

  const submittedBuffer = Buffer.from(submittedHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  return timingSafeEqual(submittedBuffer, storedBuffer);
}

// ============================================================
// CHECK OTP EXPIRY
// ============================================================

/**
 * Returns true if OTP has expired or expiry is invalid.
 */
export function isOTPExpired(
  expiry: Date | string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!expiry) {
    return true;
  }

  const expiryDate =
    expiry instanceof Date ? expiry : new Date(expiry);

  if (
    Number.isNaN(expiryDate.getTime()) ||
    Number.isNaN(now.getTime())
  ) {
    return true;
  }

  return now.getTime() >= expiryDate.getTime();
}
