
import jwt, {
  type JwtPayload,
  type SignOptions,
} from "jsonwebtoken";

// ============================================================
// CONFIGURATION
// ============================================================

const JWT_ISSUER = "aroicon-2026";
const JWT_AUDIENCE = "aroicon-2026-delegate";
const JWT_ALGORITHM = "HS256";

const DEFAULT_JWT_EXPIRY = "7d";

// ============================================================
// TYPES
// ============================================================

export interface DelegateTokenPayload extends JwtPayload {
  sub: string;
  tokenUse: "delegate";
}

// ============================================================
// SECRET
// ============================================================

function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET must be configured with at least 32 characters."
    );
  }

  return secret;
}

// ============================================================
// TOKEN EXPIRY
// ============================================================

function getJWTExpiry(): SignOptions["expiresIn"] {
  const expiry = process.env.JWT_EXPIRES?.trim();

  if (!expiry) {
    return DEFAULT_JWT_EXPIRY;
  }

  // Accept standard duration formats such as 15m, 12h, 7d.
  if (!/^\d+[smhdwy]$/.test(expiry)) {
    throw new Error(
      "Invalid JWT_EXPIRES value. Use a duration such as 7d, 12h or 30m."
    );
  }

  return expiry as SignOptions["expiresIn"];
}

// ============================================================
// GENERATE DELEGATE JWT
// ============================================================

/**
 * Creates a signed authentication token for a delegate.
 *
 * The delegate MongoDB ID is stored in the JWT subject (sub).
 * No sensitive delegate information is included in the token.
 */
export function generateJWT(delegateId: string): string {
  if (!delegateId || !delegateId.trim()) {
    throw new Error("A valid delegate ID is required.");
  }

  const payload = {
    tokenUse: "delegate" as const,
  };

  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    subject: delegateId.trim(),
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    expiresIn: getJWTExpiry(),
  };

  return jwt.sign(payload, getJWTSecret(), options);
}

// ============================================================
// VERIFY DELEGATE JWT
// ============================================================

/**
 * Verifies the token signature, expiry, issuer, audience
 * and intended token usage.
 *
 * Throws an error if the token is invalid or expired.
 */
export function verifyJWT(token: string): DelegateTokenPayload {
  if (!token || typeof token !== "string") {
    throw new Error("Authentication token is required.");
  }

  const decoded = jwt.verify(token, getJWTSecret(), {
    algorithms: [JWT_ALGORITHM],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    clockTolerance: 5,
  });

  if (
    typeof decoded === "string" ||
    !decoded.sub ||
    typeof decoded.sub !== "string" ||
    decoded.tokenUse !== "delegate"
  ) {
    throw new Error("Invalid delegate authentication token.");
  }

  return decoded as DelegateTokenPayload;
}
