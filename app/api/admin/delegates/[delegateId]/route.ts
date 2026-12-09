
import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import {connectToDatabase} from "@/lib/db/mongodb";
import { apiError, apiSuccess } from "@/lib/helpers/api-response";
import { isAdminAuthenticated } from "@/lib/helpers/admin-auth";
import { normalizeEmail } from "@/lib/helpers/normalize-email";
import { normalizeMobileNumber } from "@/lib/helpers/normalize-mobile";

import Delegate from "@/models/delegate.model";
import OTP from "@/models/otp.model";
import OTPRateLimit from "@/models/otp-rate-limit.model";

import {
  CERTIFICATES,
  getCertificateByKey,
} from "@/lib/config/certificates";

import type { CertificateKey } from "@/lib/config/certificates";


interface RouteContext {
  params: Promise<{
    delegateId: string;
  }>;
}

const certificateUpdateSchema = z
  .object({
    isEligible: z.boolean(),
    paperTitle: z.string().trim().max(500).optional(),
  })
  .strict();

const updateDelegateSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    email: z.string().trim().email().max(254).optional(),

    mobile: z
      .object({
        countryCode: z.string().min(2).max(4),
        nationalNumber: z.string().min(4).max(15),
      })
      .strict()
      .nullable()
      .optional(),

    certificates: z
      .record(z.string(), certificateUpdateSchema)
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required.",
  });

type CertificateRecord = {
  isEligible: boolean;
  data?: {
    paperTitle?: string;
  };
  isDownloaded?: boolean;
  downloadCount?: number;
  firstDownloadedAt?: Date;
  lastDownloadedAt?: Date;
  downloadHistory?: Array<{
    downloadedAt: Date;
  }>;
};

type DelegateDocument = {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  mobile?: {
    countryCode: string;
    nationalNumber: string;
    internationalNumber: string;
  };
  certificates?: Map<string, CertificateRecord> | Record<string, CertificateRecord>;
  createdAt: Date;
  updatedAt: Date;
};

function getCertificateRecords(
  certificates:
    | Map<string, CertificateRecord>
    | Record<string, CertificateRecord>
    | undefined,
): Record<string, CertificateRecord> {
  if (!certificates) return {};

  if (certificates instanceof Map) {
    return Object.fromEntries(certificates.entries());
  }

  return certificates;
}

function formatDelegate(delegate: DelegateDocument) {
  const records = getCertificateRecords(delegate.certificates);

  const certificates = CERTIFICATES.map((certificate) => {
    const record = records[certificate.key];

    return {
      key: certificate.key,
      name: certificate.name,
      description: certificate.description,
      requiresPaperTitle: certificate.requiresPaperTitle,
      isEligible: record?.isEligible ?? false,
      paperTitle: record?.data?.paperTitle ?? "",
      isDownloaded: record?.isDownloaded ?? false,
      downloadCount: record?.downloadCount ?? 0,
      firstDownloadedAt: record?.firstDownloadedAt ?? null,
      lastDownloadedAt: record?.lastDownloadedAt ?? null,
    };
  });

  const eligibleCertificates = certificates.filter(
    (certificate) => certificate.isEligible,
  );

  return {
    id: String(delegate._id),
    name: delegate.name,
    email: delegate.email,
    mobile: delegate.mobile ?? null,
    certificates,
    eligibleCertificateCount: eligibleCertificates.length,
    downloadedCertificateCount: eligibleCertificates.filter(
      (certificate) => certificate.isDownloaded,
    ).length,
    totalDownloads: certificates.reduce(
      (total, certificate) => total + certificate.downloadCount,
      0,
    ),
    createdAt: delegate.createdAt,
    updatedAt: delegate.updatedAt,
  };
}

function getValidationErrors(error: z.ZodError) {
  return error.issues.reduce<Record<string, string[]>>((result, issue) => {
    const field = issue.path.join(".") || "general";

    result[field] ??= [];
    result[field].push(issue.message);

    return result;
  }, {});
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function getDelegateId(context: RouteContext) {
  const { delegateId } = await context.params;

  if (!mongoose.Types.ObjectId.isValid(delegateId)) {
    return null;
  }

  return delegateId;
}

// =========================================================
// GET - GET SINGLE DELEGATE
// =========================================================

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized access.", { status: 401 });
    }

    const delegateId = await getDelegateId(context);

    if (!delegateId) {
      return apiError("Invalid delegate ID.", { status: 400 });
    }

    await connectToDatabase();

    const delegate = await Delegate.findById(delegateId)
      .select(
        "name email mobile certificates createdAt updatedAt",
      )
      .exec();

    if (!delegate) {
      return apiError("Delegate not found.", { status: 404 });
    }

    return apiSuccess(formatDelegate(delegate.toObject() as DelegateDocument), {
      message: "Delegate fetched successfully.",
    });
  } catch (error) {
    console.error("Admin get delegate error:", error);

    return apiError("Unable to fetch delegate.", {
      status: 500,
    });
  }
}

// =========================================================
// PUT - UPDATE DELEGATE
// =========================================================

export async function PUT(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized access.", { status: 401 });
    }

    const delegateId = await getDelegateId(context);

    if (!delegateId) {
      return apiError("Invalid delegate ID.", { status: 400 });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return apiError("Invalid JSON request body.", {
        status: 400,
      });
    }

    const validation = updateDelegateSchema.safeParse(body);

    if (!validation.success) {
      return apiError("Please check the submitted details.", {
        status: 422,
        errors: getValidationErrors(validation.error),
      });
    }

    const input = validation.data;

    await connectToDatabase();

    const delegate = await Delegate.findById(delegateId).exec();

    if (!delegate) {
      return apiError("Delegate not found.", { status: 404 });
    }

    // -----------------------------------------------------
    // UPDATE NAME
    // -----------------------------------------------------

    if (input.name !== undefined) {
      delegate.name = input.name;
    }

    // -----------------------------------------------------
    // UPDATE EMAIL
    // -----------------------------------------------------

    if (input.email !== undefined) {
      const normalizedEmail = normalizeEmail(input.email);

if (!normalizedEmail) {
  return apiError("Please provide a valid email address.", {
    status: 422,
  });
}

delegate.email = normalizedEmail.email;
    }

    // -----------------------------------------------------
    // UPDATE MOBILE
    // -----------------------------------------------------

    if (input.mobile !== undefined) {
      if (input.mobile === null) {
        delegate.mobile = undefined;
      } else {
        const normalizedMobile = normalizeMobileNumber({
          countryCode: input.mobile.countryCode,
          nationalNumber: input.mobile.nationalNumber,
        });

        if (!normalizedMobile) {
          return apiError("Please provide a valid mobile number.", {
            status: 422,
          });
        }

        delegate.mobile = {
          countryCode: normalizedMobile.countryCode,
          nationalNumber: normalizedMobile.nationalNumber,
          internationalNumber: normalizedMobile.internationalNumber,
        };
      }
    }

    
    // -----------------------------------------------------
// UPDATE CERTIFICATE ELIGIBILITY
// -----------------------------------------------------

if (input.certificates) {
  const certificateEntries = Object.entries(input.certificates);

  const certificates = delegate.certificates;

  if (!certificates) {
    return apiError("Certificate records are not initialized.", {
      status: 500,
    });
  }

  // ---------------------------------------------------
  // VALIDATE CERTIFICATE KEYS AND REQUIRED PAPER TITLES
  // ---------------------------------------------------

  for (const [key, certificateInput] of certificateEntries) {
    const certificate = getCertificateByKey(key);

    if (!certificate) {
      return apiError(`Invalid certificate key: ${key}`, {
        status: 422,
      });
    }

    if (certificateInput.isEligible && certificate.requiresPaperTitle) {
      const existingRecord = certificates.get(key);
      const existingTitle = existingRecord?.data?.paperTitle;

      const paperTitle =
        certificateInput.paperTitle ?? existingTitle;

      if (!paperTitle?.trim()) {
        return apiError(
          `${certificate.name} requires a paper title.`,
          { status: 422 },
        );
      }
    }
  }

  // ---------------------------------------------------
  // UPDATE CERTIFICATE RECORDS
  // ---------------------------------------------------

  for (const [key, certificateInput] of certificateEntries) {
    const existingRecord = certificates.get(key);

    if (existingRecord) {
      // Preserve existing download tracking and history.
      existingRecord.isEligible = certificateInput.isEligible;

      if (certificateInput.paperTitle !== undefined) {
        existingRecord.data = {
          ...existingRecord.data,
          paperTitle: certificateInput.paperTitle,
        };
      }

      certificates.set(key, existingRecord);
    }  else {
  // Create a new certificate record.
  certificates.set(key, {
    isEligible: certificateInput.isEligible,
    data: {
      paperTitle: certificateInput.paperTitle ?? "",
    },
    isDownloaded: false,
    downloadCount: 0,
    firstDownloadedAt: null,
lastDownloadedAt: null,
    downloadHistory: [],
  });
}
  }

  delegate.markModified("certificates");
}

    // -----------------------------------------------------
    // SAVE
    // -----------------------------------------------------

    await delegate.save();

    return apiSuccess(
      formatDelegate(delegate.toObject() as DelegateDocument),
      {
        message: "Delegate updated successfully.",
      },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return apiError(
        "A delegate with this email or mobile number already exists.",
        { status: 409 },
      );
    }

    console.error("Admin update delegate error:", error);

    return apiError("Unable to update delegate.", {
      status: 500,
    });
  }
}

// =========================================================
// DELETE - PERMANENTLY DELETE DELEGATE
// =========================================================

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized access.", { status: 401 });
    }

    const delegateId = await getDelegateId(context);

    if (!delegateId) {
      return apiError("Invalid delegate ID.", { status: 400 });
    }

    await connectToDatabase();

    const delegate = await Delegate.findById(delegateId)
      .select("email mobile.internationalNumber")
      .exec();

    if (!delegate) {
      return apiError("Delegate not found.", { status: 404 });
    }

    const identifiers: Array<{
  channel: "email" | "mobile";
  identifier: string;
}> = [
  {
    channel: "email",
    identifier: delegate.email,
  },
];

if (delegate.mobile?.internationalNumber) {
  identifiers.push({
    channel: "mobile",
    identifier: delegate.mobile.internationalNumber,
  });
}

// Delete OTP records associated with this delegate.
await OTP.deleteMany({
  $or: [
    { delegateId: delegate._id },
    ...identifiers,
  ],
});

// Delete associated OTP rate-limit records.
await OTPRateLimit.deleteMany({
  $or: identifiers,
});

    // Permanently delete the delegate.
    await Delegate.deleteOne({ _id: delegate._id });

    return apiSuccess(
      {
        id: String(delegate._id),
      },
      {
        message: "Delegate deleted successfully.",
      },
    );
  } catch (error) {
    console.error("Admin delete delegate error:", error);

    return apiError("Unable to delete delegate.", {
      status: 500,
    });
  }
}
