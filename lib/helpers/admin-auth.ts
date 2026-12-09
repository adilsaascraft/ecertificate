
import "server-only";

import { timingSafeEqual } from "node:crypto";

/**
 * Validates the organizer's admin key from the request header.
 *
 * Expected header:
 * x-admin-key: YOUR_ADMIN_KEY
 */
export function isAdminAuthenticated(request: Request): boolean {
  const configuredKey = process.env.Admin_Key;

  // Fail closed if the environment variable is missing.
  if (!configuredKey) {
    console.error("[ADMIN_AUTH] Admin_Key environment variable is missing.");
    return false;
  }

  const providedKey = request.headers.get("x-admin-key");

  if (!providedKey) {
    return false;
  }

  // Avoid unnecessary comparison of empty or excessively long values.
  if (
    providedKey.length === 0 ||
    providedKey.length > 1024 ||
    configuredKey.length > 1024
  ) {
    return false;
  }

  const configuredBuffer = Buffer.from(configuredKey, "utf8");
  const providedBuffer = Buffer.from(providedKey, "utf8");

  // timingSafeEqual requires buffers of equal length.
  if (configuredBuffer.length !== providedBuffer.length) {
    return false;
  }

  return timingSafeEqual(configuredBuffer, providedBuffer);
}
