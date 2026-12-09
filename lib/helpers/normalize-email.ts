
import "server-only";

// ============================================================
// TYPES
// ============================================================

export interface NormalizedEmail {
  email: string;
}

// ============================================================
// CONFIGURATION
// ============================================================

const MAX_EMAIL_LENGTH = 254;

// ============================================================
// NORMALIZE EMAIL
// ============================================================

/**
 * Validates and normalizes an email address.
 *
 * - Removes leading and trailing whitespace.
 * - Converts the address to lowercase.
 * - Rejects invalid formats.
 * - Enforces the maximum email length.
 *
 * Returns the normalized email address.
 */
export function normalizeEmail(value: string): NormalizedEmail {
  if (typeof value !== "string") {
    throw new Error("Email address is required.");
  }

  const email = value.trim().toLowerCase();

  if (!email) {
    throw new Error("Email address is required.");
  }

  if (email.length > MAX_EMAIL_LENGTH) {
    throw new Error("Email address is too long.");
  }

  // Reject whitespace and control characters.
  if (/[\s\u0000-\u001f\u007f]/.test(email)) {
    throw new Error("Email address contains invalid characters.");
  }

  // Basic email structure validation.
  const emailRegex =
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

  if (!emailRegex.test(email)) {
    throw new Error("Please enter a valid email address.");
  }

  // Reject consecutive dots.
  if (email.includes("..")) {
    throw new Error("Email address cannot contain consecutive dots.");
  }

  const [localPart, domain] = email.split("@");

  if (
    !localPart ||
    localPart.length > 64 ||
    !domain ||
    domain.length > 253
  ) {
    throw new Error("Please enter a valid email address.");
  }

  return { email };
}

// ============================================================
// CHECK EMAIL VALIDITY
// ============================================================

/**
 * Returns true if the email address is valid.
 * Does not throw validation errors.
 */
export function isValidEmail(value: string): boolean {
  try {
    normalizeEmail(value);
    return true;
  } catch {
    return false;
  }
}
