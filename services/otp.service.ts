
import "server-only";

import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/db/mongodb";

import Delegate from "@/models/delegate.model";
import OTP from "@/models/otp.model";
import OTPRateLimit, {
  type OTPChannel,
} from "@/models/otp-rate-limit.model";

import {
  OTP_EXPIRY_MS,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_REQUESTS_PER_WINDOW,
  OTP_MAX_RESENDS,
  OTP_REQUEST_WINDOW_MS,
  OTP_RESEND_COOLDOWN_MS,
} from "@/lib/config/otp";

import {
  generateOTP,
  generateOTPExpiry,
  hashOTP,
  isOTPExpired,
  verifyOTPHash,
} from "@/lib/helpers/generate-otp";

import { normalizeEmail } from "@/lib/helpers/normalize-email";
import { normalizeMobileNumber } from "@/lib/helpers/normalize-mobile";
import { generateJWT } from "@/lib/helpers/jwt";
import { sendEmailWithTemplate } from "@/lib/helpers/send-email";
import { sendOTPSMS } from "@/lib/helpers/send-otp-sms";

// =========================================================
// TYPES
// =========================================================

interface SendOTPResult {
  channel: OTPChannel;
  identifier: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

interface VerifyOTPInput {
  channel: OTPChannel;
  identifier: string;
  otp: string;
}

interface VerifyOTPResult {
  token: string;
  delegateId: string;
}

interface SendOTPInput {
  channel: OTPChannel;
  identifier: string;
  delegateId: mongoose.Types.ObjectId;
  name: string;
}

export class OTPServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = "OTPServiceError";
  }
}

// =========================================================
// CONSTANTS
// =========================================================

// A pending delivery is considered abandoned after 30 seconds.
// The delivery helpers have their own 15-second timeout.
const OTP_PENDING_LOCK_MS = 30_000;

// =========================================================
// RATE LIMITING
// =========================================================

/**
 * Atomically increments the request counter.
 *
 * Each identifier and channel has an independent request window.
 */
async function consumeRateLimit(
  channel: OTPChannel,
  identifier: string,
): Promise<void> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - OTP_REQUEST_WINDOW_MS);

  const activeRecord = await OTPRateLimit.findOneAndUpdate(
    {
      channel,
      identifier,
      windowStartedAt: { $gt: windowStart },
      requestCount: { $lt: OTP_MAX_REQUESTS_PER_WINDOW },
    },
    {
      $inc: { requestCount: 1 },
    },
    { new: true },
  );

  if (activeRecord) return;

  const expiredRecord = await OTPRateLimit.findOneAndUpdate(
    {
      channel,
      identifier,
      windowStartedAt: { $lte: windowStart },
    },
    {
      $set: {
        requestCount: 1,
        windowStartedAt: now,
      },
    },
    { new: true },
  );

  if (expiredRecord) return;

  try {
    await OTPRateLimit.create({
      channel,
      identifier,
      requestCount: 1,
      windowStartedAt: now,
    });

    return;
  } catch (error) {
    if (
      !(
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      )
    ) {
      throw error;
    }
  }

  // Another request may have created the record concurrently.
  const retryRecord = await OTPRateLimit.findOneAndUpdate(
    {
      channel,
      identifier,
      windowStartedAt: { $gt: windowStart },
      requestCount: { $lt: OTP_MAX_REQUESTS_PER_WINDOW },
    },
    {
      $inc: { requestCount: 1 },
    },
    { new: true },
  );

  if (retryRecord) return;

  throw new OTPServiceError(
    "Too many OTP requests. Please try again after your request limit resets.",
    429,
  );
}

// =========================================================
// OTP DELIVERY
// =========================================================

/**
 * Sends an OTP through the selected channel.
 *
 * Email template:
 * - ZEPTO_OTP_TEMPLATE_KEY
 * - Merge fields: name, otp, expiryMinutes
 */
async function deliverOTP(
  channel: OTPChannel,
  identifier: string,
  name: string,
  otp: string,
): Promise<void> {
  if (channel === "email") {
    const templateKey = process.env.ZEPTO_OTP_TEMPLATE_KEY;

    if (!templateKey) {
      throw new OTPServiceError(
        "Email OTP configuration is missing.",
        500,
      );
    }

    await sendEmailWithTemplate({
      to: identifier,
      name,
      templateKey,
      mergeInfo: {
        name,
        otp,
        expiryMinutes: OTP_EXPIRY_MS / 60_000,
      },
    });

    return;
  }

  await sendOTPSMS({
    mobile: identifier,
    otp,
  });
}

// =========================================================
// OTP DOCUMENT INITIALIZATION
// =========================================================

/**
 * Ensures that one OTP document exists for the identifier and channel.
 */
async function ensureOTPDocument(
  input: SendOTPInput,
): Promise<void> {
  try {
    await OTP.findOneAndUpdate(
      {
        channel: input.channel,
        identifier: input.identifier,
      },
      {
        $setOnInsert: {
          delegateId: input.delegateId,
          channel: input.channel,
          identifier: input.identifier,
          attempts: 0,
          maxAttempts: OTP_MAX_ATTEMPTS,
          resendCount: 0,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    );
  } catch (error) {
    // Handle concurrent first-time requests.
    if (
      !(
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      )
    ) {
      throw error;
    }
  }
}

// =========================================================
// OTP RESERVATION
// =========================================================

/**
 * Atomically reserves a new OTP delivery.
 *
 * A pending OTP cannot be verified until the provider confirms delivery.
 * The previous active OTP remains untouched during delivery.
 */
async function reserveOTP(
  input: SendOTPInput,
  otpHash: string,
  expiresAt: Date,
): Promise<string> {
  const now = new Date();

  const cooldownCutoff = new Date(
    now.getTime() - OTP_RESEND_COOLDOWN_MS,
  );

  const pendingLockCutoff = new Date(
    now.getTime() - OTP_PENDING_LOCK_MS,
  );

  await ensureOTPDocument(input);

  const record = await OTP.findOneAndUpdate(
    {
      channel: input.channel,
      identifier: input.identifier,

      $and: [
        // Enforce resend cooldown.
        {
          $or: [
            { lastRequestAt: { $exists: false } },
            { lastRequestAt: { $lte: cooldownCutoff } },
          ],
        },

        // Prevent simultaneous delivery reservations.
        {
          $or: [
            { pendingStartedAt: { $exists: false } },
            { pendingStartedAt: { $lte: pendingLockCutoff } },
          ],
        },

        // Enforce resend limit only while an active OTP exists.
        {
          $or: [
            { expiresAt: { $exists: false } },
            { expiresAt: { $lte: now } },
            { resendCount: { $lt: OTP_MAX_RESENDS } },
          ],
        },
      ],
    },
    {
      $set: {
        delegateId: input.delegateId,
        pendingOtpHash: otpHash,
        pendingExpiresAt: expiresAt,
        pendingStartedAt: now,
        lastRequestAt: now,

        // Keep the document alive while delivery is pending.
        purgeAt: expiresAt,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (record) return String(record._id);

  const currentRecord = await OTP.findOne({
    channel: input.channel,
    identifier: input.identifier,
  }).select("lastRequestAt resendCount expiresAt pendingStartedAt");

  if (
    currentRecord?.lastRequestAt &&
    now.getTime() - currentRecord.lastRequestAt.getTime() <
      OTP_RESEND_COOLDOWN_MS
  ) {
    const remainingSeconds = Math.ceil(
      (
        OTP_RESEND_COOLDOWN_MS -
        (now.getTime() - currentRecord.lastRequestAt.getTime())
      ) / 1000,
    );

    throw new OTPServiceError(
      `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
      429,
    );
  }

  if (
    currentRecord?.expiresAt &&
    currentRecord.expiresAt.getTime() > now.getTime() &&
    currentRecord.resendCount >= OTP_MAX_RESENDS
  ) {
    throw new OTPServiceError(
      "Maximum OTP resends reached. Please try again after the current OTP expires.",
      429,
    );
  }

  throw new OTPServiceError(
    "An OTP request is already being processed. Please try again shortly.",
    429,
  );
}

// =========================================================
// OTP DELIVERY COMPLETION
// =========================================================

/**
 * Promotes a pending OTP to active after successful delivery.
 */
async function activateOTP(
  documentId: string,
  otpHash: string,
  expiresAt: Date,
  wasResend: boolean,
): Promise<void> {
  const update = await OTP.updateOne(
    {
      _id: documentId,
      pendingOtpHash: otpHash,
    },
    {
      $set: {
        otpHash,
        expiresAt,
        lastSentAt: new Date(),
        attempts: 0,
        purgeAt: expiresAt,
      },
      ...(wasResend ? { $inc: { resendCount: 1 } } : {}),
      $unset: {
        pendingOtpHash: 1,
        pendingExpiresAt: 1,
        pendingStartedAt: 1,
      },
    },
    {
      runValidators: true,
    },
  );

  if (update.modifiedCount !== 1) {
    throw new OTPServiceError(
      "OTP delivery could not be finalized. Please request a new OTP.",
      500,
    );
  }
}

/**
 * Clears only the pending OTP after failed delivery.
 *
 * An existing active OTP is preserved.
 */
async function clearPendingOTP(
  documentId: string,
  otpHash: string,
): Promise<void> {
  const record = await OTP.findOne({
    _id: documentId,
    pendingOtpHash: otpHash,
  }).select("expiresAt");

  if (!record) return;

  const update = await OTP.updateOne(
    {
      _id: documentId,
      pendingOtpHash: otpHash,
    },
    {
      $unset: {
        pendingOtpHash: 1,
        pendingExpiresAt: 1,
        pendingStartedAt: 1,
      },
      ...(record.expiresAt
        ? { $set: { purgeAt: record.expiresAt } }
        : { $unset: { purgeAt: 1 } }),
    },
  );

  void update;
}

// =========================================================
// SEND OTP
// =========================================================

/**
 * Sends an OTP to a registered delegate's email address.
 */
export async function sendEmailOTP(
  emailInput: string,
): Promise<SendOTPResult> {
  await connectToDatabase();

  const { email } = normalizeEmail(emailInput);

  const delegate = await Delegate.findOne({ email })
    .select("_id name email")
    .lean();

  if (!delegate) {
    throw new OTPServiceError(
      "No delegate found with this email address.",
      404,
    );
  }

  return sendOTP({
    channel: "email",
    identifier: email,
    delegateId: delegate._id,
    name: delegate.name,
  });
}

/**
 * Sends an OTP to a registered delegate's mobile number.
 */
export async function sendMobileOTP(input: {
  countryCode: string;
  nationalNumber: string;
}): Promise<SendOTPResult> {
  await connectToDatabase();

  const mobile = normalizeMobileNumber(input);
  const identifier = mobile.internationalNumber;

  const delegate = await Delegate.findOne({
    "mobile.internationalNumber": identifier,
  })
    .select("_id name")
    .lean();

  if (!delegate) {
    throw new OTPServiceError(
      "No delegate found with this mobile number.",
      404,
    );
  }

  return sendOTP({
    channel: "mobile",
    identifier,
    delegateId: delegate._id,
    name: delegate.name,
  });
}

/**
 * Shared OTP sending workflow.
 */
async function sendOTP(
  input: SendOTPInput,
): Promise<SendOTPResult> {
  const { channel, identifier, name } = input;

  const now = new Date();

  const otp = generateOTP();
  const otpHash = hashOTP(otp, identifier);
  const expiresAt = generateOTPExpiry(now);

  // Count every request, including resends and failed deliveries.
  await consumeRateLimit(channel, identifier);

  // Check whether this request replaces an unexpired active OTP.
  const previousOTP = await OTP.findOne({
    channel,
    identifier,
    expiresAt: { $gt: now },
    otpHash: { $exists: true },
  }).select("resendCount");

  const wasResend = Boolean(previousOTP);

  // Reserve the delivery atomically before calling the provider.
  const documentId = await reserveOTP(
    input,
    otpHash,
    expiresAt,
  );

  try {
    await deliverOTP(channel, identifier, name, otp);
  } catch (error) {
    await clearPendingOTP(documentId, otpHash);
    throw error;
  }

  // Activate only after provider delivery succeeds.
  await activateOTP(
    documentId,
    otpHash,
    expiresAt,
    wasResend,
  );

  return {
    channel,
    identifier,
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
    resendAvailableInSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
  };
}

// =========================================================
// VERIFY OTP
// =========================================================

/**
 * Verifies an OTP, consumes it once, and issues a delegate JWT.
 */
export async function verifyDelegateOTP(
  input: VerifyOTPInput,
): Promise<VerifyOTPResult> {
  await connectToDatabase();

  const { channel, otp: submittedOTP } = input;

  if (channel !== "email" && channel !== "mobile") {
    throw new OTPServiceError("Invalid OTP channel.");
  }

  if (
    typeof submittedOTP !== "string" ||
    !/^\d{6}$/.test(submittedOTP)
  ) {
    throw new OTPServiceError("Please enter a valid 6-digit OTP.");
  }

  let identifier: string;

if (channel === "email") {
  identifier = normalizeEmail(input.identifier).email;
} else {
  if (typeof input.identifier !== "string") {
    throw new OTPServiceError("Invalid mobile number.");
  }

  // Remove +, spaces, and other formatting characters.
  // This matches mobile.internationalNumber and the saved OTP identifier.
  identifier = input.identifier.replace(/\D/g, "");

  if (!/^[1-9]\d{7,14}$/.test(identifier)) {
    throw new OTPServiceError("Invalid mobile number.");
  }
}

  const now = new Date();

  const otpRecord = await OTP.findOne({
    channel,
    identifier,
    otpHash: { $exists: true },
    expiresAt: { $gt: now },
  }).select("+otpHash");

  if (!otpRecord || !otpRecord.otpHash || !otpRecord.expiresAt) {
    throw new OTPServiceError(
      "OTP not found or expired. Please request a new OTP.",
      410,
    );
  }

  if (isOTPExpired(otpRecord.expiresAt, now)) {
    throw new OTPServiceError(
      "OTP has expired. Please request a new OTP.",
      410,
    );
  }

  if (otpRecord.attempts >= otpRecord.maxAttempts) {
    throw new OTPServiceError(
      "Maximum verification attempts reached. Please request a new OTP.",
      429,
    );
  }

  const isValid = verifyOTPHash(
    submittedOTP,
    otpRecord.otpHash,
    identifier,
  );

  if (!isValid) {
    const updatedRecord = await OTP.findOneAndUpdate(
      {
        _id: otpRecord._id,
        otpHash: otpRecord.otpHash,
        expiresAt: { $gt: now },
        attempts: { $lt: otpRecord.maxAttempts },
      },
      {
        $inc: { attempts: 1 },
      },
      { new: true },
    );

    if (!updatedRecord) {
      throw new OTPServiceError(
        "OTP is no longer valid. Please request a new OTP.",
        410,
      );
    }

    if (updatedRecord.attempts >= updatedRecord.maxAttempts) {
      throw new OTPServiceError(
        "Maximum verification attempts reached. Please request a new OTP.",
        429,
      );
    }

    throw new OTPServiceError("Incorrect OTP.");
  }

  const delegateExists = await Delegate.exists({
    _id: otpRecord.delegateId,
  });

  if (!delegateExists) {
    throw new OTPServiceError(
      "Delegate account not found.",
      404,
    );
  }

  const token = generateJWT(String(otpRecord.delegateId));

  // Atomic deletion: only one concurrent verification can succeed.
  const consumedOTP = await OTP.findOneAndDelete({
    _id: otpRecord._id,
    otpHash: otpRecord.otpHash,
    expiresAt: { $gt: now },
    attempts: { $lt: otpRecord.maxAttempts },
  });

  if (!consumedOTP) {
    throw new OTPServiceError(
      "OTP has already been used or is no longer valid.",
      409,
    );
  }

  return {
    token,
    delegateId: String(otpRecord.delegateId),
  };
}
