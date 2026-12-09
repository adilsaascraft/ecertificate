
import mongoose, { Schema, type Model, type Types } from "mongoose";

export type OTPChannel = "email" | "mobile";

export interface IOTPRateLimit {
  _id: Types.ObjectId;
  identifier: string;
  channel: OTPChannel;
  requestCount: number;
  windowStartedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const otpRateLimitSchema = new Schema<IOTPRateLimit>(
  {
    identifier: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    channel: {
      type: String,
      required: true,
      enum: ["email", "mobile"],
    },

    requestCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    windowStartedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "otp_rate_limits",
  },
);

// One rate-limit record per channel and normalized identifier.
otpRateLimitSchema.index(
  { channel: 1, identifier: 1 },
  { unique: true, name: "unique_otp_rate_limit" },
);

const OTPRateLimit: Model<IOTPRateLimit> =
  (mongoose.models.OTPRateLimit as Model<IOTPRateLimit>) ||
  mongoose.model<IOTPRateLimit>("OTPRateLimit", otpRateLimitSchema);

export default OTPRateLimit;
