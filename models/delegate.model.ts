
import mongoose, { Schema, Types, model, models } from "mongoose";

// ============================================================
// TYPES
// ============================================================

export interface ICertificateData {
  paperTitle?: string;
}

export interface ICertificateDownload {
  downloadedAt: Date;
}

export interface ICertificateRecord {
  isEligible: boolean;
  data: ICertificateData;
  isDownloaded: boolean;
  downloadCount: number;
  firstDownloadedAt: Date | null;
  lastDownloadedAt: Date | null;
  downloadHistory: ICertificateDownload[];
}

export interface IDelegateMobile {
  countryCode: string;
  nationalNumber: string;
  internationalNumber: string;
}

export interface IDelegate {
  name: string;
  email: string;
  mobile?: IDelegateMobile;
  certificates: Map<string, ICertificateRecord>;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// CERTIFICATE DOWNLOAD HISTORY SCHEMA
// ============================================================

const certificateDownloadSchema = new Schema<ICertificateDownload>(
  {
    downloadedAt: {
      type: Date,
      required: true,
    },
  },
  {
    _id: false,
  }
);

// ============================================================
// CERTIFICATE DATA SCHEMA
// ============================================================

const certificateDataSchema = new Schema<ICertificateData>(
  {
    paperTitle: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    _id: false,
  }
);

// ============================================================
// CERTIFICATE RECORD SCHEMA
// ============================================================

const certificateRecordSchema = new Schema<ICertificateRecord>(
  {
    isEligible: {
      type: Boolean,
      default: false,
      required: true,
    },

    data: {
      type: certificateDataSchema,
      default: () => ({}),
    },

    isDownloaded: {
      type: Boolean,
      default: false,
      required: true,
    },

    downloadCount: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },

    firstDownloadedAt: {
      type: Date,
      default: null,
    },

    lastDownloadedAt: {
      type: Date,
      default: null,
    },

    downloadHistory: {
      type: [certificateDownloadSchema],
      default: [],
    },
  },
  {
    _id: false,
  }
);

// ============================================================
// MOBILE SCHEMA
// ============================================================

const delegateMobileSchema = new Schema<IDelegateMobile>(
  {
    countryCode: {
      type: String,
      required: true,
      match: /^\+\d{1,3}$/,
    },

    nationalNumber: {
      type: String,
      required: true,
      match: /^\d+$/,
    },

    // Complete international number without the + symbol.
    // Example: +91 9876543210 becomes 919876543210.
    internationalNumber: {
      type: String,
      required: true,
      match: /^\d{8,15}$/,
    },
  },
  {
    _id: false,
  }
);

// ============================================================
// DELEGATE SCHEMA
// ============================================================

const delegateSchema = new Schema<IDelegate>(
  {
    name: {
      type: String,
      required: [true, "Delegate name is required"],
      trim: true,
      maxlength: 150,
    },

    email: {
      type: String,
      required: [true, "Email address is required"],
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    mobile: {
      type: delegateMobileSchema,
      default: undefined,
    },

    // Dynamic certificate keys.
    // Exact 26 category keys will be maintained centrally.
    certificates: {
      type: Map,
      of: certificateRecordSchema,
      default: () => new Map(),
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  }
);

// ============================================================
// INDEXES
// ============================================================

// Email must be unique across delegates.
delegateSchema.index(
  { email: 1 },
  {
    unique: true,
    name: "delegate_email_unique",
  }
);

// Useful for mobile-based login and lookup.
delegateSchema.index(
  { "mobile.internationalNumber": 1 },
  {
    sparse: true,
    name: "delegate_mobile_lookup",
  }
);

// ============================================================
// MODEL
// ============================================================

const Delegate =
  (models.Delegate as mongoose.Model<IDelegate>) ||
  model<IDelegate>("Delegate", delegateSchema);

export default Delegate;
