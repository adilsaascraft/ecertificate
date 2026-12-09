
import "server-only";

import type { JwtPayload } from "jsonwebtoken";

import { verifyJWT } from "@/lib/helpers/jwt";

// =========================================================
// TYPES
// =========================================================

export interface AuthenticatedDelegate {
  delegateId: string;
}

interface DelegateTokenPayload extends JwtPayload {
  tokenUse?: string;
}

// =========================================================
// TOKEN EXTRACTION
// =========================================================

/**
 * Extracts a Bearer token from the Authorization header.
 */
export function getBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");

  if (!authorization) return null;

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  return match?.[1] ?? null;
}

// =========================================================
// DELEGATE AUTHENTICATION
// =========================================================

/**
 * Verifies the delegate JWT and returns the authenticated delegate ID.
 *
 * Returns null when:
 * - Authorization header is missing.
 * - Bearer token is malformed.
 * - JWT is invalid or expired.
 * - Token does not belong to a delegate.
 * - Delegate ID is invalid.
 */
export function getAuthenticatedDelegate(
  request: Request,
): AuthenticatedDelegate | null {
  const token = getBearerToken(request);

  if (!token) return null;

  try {
    const payload = verifyJWT(token) as DelegateTokenPayload;

    if (
      !payload ||
      typeof payload !== "object" ||
      payload.tokenUse !== "delegate" ||
      typeof payload.sub !== "string" ||
      !/^[a-f\d]{24}$/i.test(payload.sub)
    ) {
      return null;
    }

    return {
      delegateId: payload.sub,
    };
  } catch {
    return null;
  }
}

// =========================================================
// AUTHORIZATION CHECK
// =========================================================

/**
 * Checks whether a request has a valid delegate authentication token.
 */
export function isDelegateAuthenticated(request: Request): boolean {
  return getAuthenticatedDelegate(request) !== null;
}
