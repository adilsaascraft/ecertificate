
import "server-only";

import mongoose, {
  Schema,
  Types,
  model,
  models,
} from "mongoose";

import {
  OTP_MAX_ATTEMPTS,
  OTP_MAX_RESENDS,
} from "@/lib/config/otp";

// ============================================================
// TYPES
// ============================================================

export type OTPChannel = "email" | "mobile";

export interface IOTP {
  delegateId: Types.ObjectId;
  channel: OTPChannel;
  identifier: string;

  // Active OTP: populated only after successful delivery.
  otpHash?: string;
  expiresAt?: Date;

  attempts: number;
  maxAttempts: number;
  resendCount: number;
  lastSentAt?: Date;

  // Pending OTP: used while the delivery provider is processing.
  pendingOtpHash?: string;
  pendingExpiresAt?: Date;
  pendingStartedAt?: Date;

  // Prevents concurrent OTP requests.
  lastRequestAt?: Date;

  // MongoDB TTL cleanup date.
  purgeAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// OTP SCHEMA
// ============================================================

const otpSchema = new Schema<IOTP>(
  {
    delegateId: {
      type: Schema.Types.ObjectId,
      ref: "Delegate",
      required: true,
      index: true,
    },

    channel: {
      type: String,
      enum: ["email", "mobile"],
      required: true,
    },

    // Email: normalized lowercase email.
    // Mobile: international number without "+".
    identifier: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    // Active OTP hash.
    otpHash: {
      type: String,
      select: false,
      match: /^[a-f0-9]{64}$/i,
    },

    expiresAt: {
      type: Date,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },

    maxAttempts: {
      type: Number,
      default: OTP_MAX_ATTEMPTS,
      min: 1,
      max: OTP_MAX_ATTEMPTS,
      required: true,
    },

    resendCount: {
      type: Number,
      default: 0,
      min: 0,
      max: OTP_MAX_RESENDS,
      required: true,
    },

    lastSentAt: {
      type: Date,
    },

    // Pending delivery fields.
    pendingOtpHash: {
      type: String,
      select: false,
      match: /^[a-f0-9]{64}$/i,
    },

    pendingExpiresAt: {
      type: Date,
    },

    pendingStartedAt: {
      type: Date,
    },

    // Timestamp of the latest OTP request reservation.
    lastRequestAt: {
      type: Date,
    },

    // TTL cleanup happens only after the latest active or pending OTP expires.
    purgeAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  },
);

// ============================================================
// INDEXES
// ============================================================

// One OTP document per identifier and channel.
otpSchema.index(
  {
    channel: 1,
    identifier: 1,
  },
  {
    unique: true,
    name: "otp_channel_identifier_unique",
  },
);

// Automatically remove documents after purgeAt.
otpSchema.index(
  {
    purgeAt: 1,
  },
  {
    expireAfterSeconds: 0,
    name: "otp_purge_ttl",
  },
);

// ============================================================
// MODEL
// ============================================================

const OTP =
  (models.OTP as mongoose.Model<IOTP>) ||
  model<IOTP>("OTP", otpSchema);

export default OTP;
