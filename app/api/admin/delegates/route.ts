
import { NextRequest } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";

import { connectToDatabase } from "@/lib/db/mongodb";

import {
  isAdminAuthenticated,
} from "@/lib/helpers/admin-auth";

import {
  apiSuccess,
  apiError,
} from "@/lib/helpers/api-response";

import {
  getPagination,
  buildPaginationMeta,
} from "@/lib/helpers/pagination";

import { buildSearch } from "@/lib/helpers/search";
import { normalizeEmail } from "@/lib/helpers/normalize-email";
import { normalizeMobileNumber } from "@/lib/helpers/normalize-mobile";

import Delegate from "@/models/delegate.model";

import {
  CERTIFICATES,
  getCertificateByKey,
} from "@/lib/config/certificates";

// =========================================================
// VALIDATION
// =========================================================

const certificateInputSchema = z.object({
  isEligible: z.boolean(),
  paperTitle: z.string().trim().max(500).optional(),
});

const createDelegateSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(254),

  mobile: z.object({
    countryCode: z.string().min(2).max(4),
    nationalNumber: z.string().min(4).max(15),
  }).optional(),

  certificates: z.record(
    z.string(),
    certificateInputSchema,
  ).optional(),
}).strict();

// =========================================================
// TYPES
// =========================================================

interface CertificateRecord {
  isEligible?: boolean;
  data?: {
    paperTitle?: string;
  };
  isDownloaded?: boolean;
  downloadCount?: number;
  firstDownloadedAt?: Date;
  lastDownloadedAt?: Date;
}

interface DelegateDocument {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  mobile?: {
    countryCode?: string;
    nationalNumber?: string;
    internationalNumber?: string;
  } | null;
  certificates?: Map<string, CertificateRecord> |
    Record<string, CertificateRecord>;
  createdAt: Date;
  updatedAt: Date;
}

// =========================================================
// HELPERS
// =========================================================

function getCertificateRecords(
  certificates:
    | Map<string, CertificateRecord>
    | Record<string, CertificateRecord>
    | undefined,
): Record<string, CertificateRecord> {
  if (certificates instanceof Map) {
    return Object.fromEntries(certificates.entries());
  }

  if (certificates && typeof certificates === "object") {
    return certificates;
  }

  return {};
}

function formatDelegate(delegate: DelegateDocument) {
  const records = getCertificateRecords(delegate.certificates);

  const certificates = CERTIFICATES.map((certificate) => {
    const record = records[certificate.key];

    return {
      key: certificate.key,
      name: certificate.name,
      isEligible: record?.isEligible ?? false,
      paperTitle: record?.data?.paperTitle ?? null,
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
    totalDownloads: eligibleCertificates.reduce(
      (total, certificate) => total + certificate.downloadCount,
      0,
    ),
    createdAt: delegate.createdAt,
    updatedAt: delegate.updatedAt,
  };
}

// =========================================================
// GET - LIST DELEGATES
// =========================================================

export async function GET(request: NextRequest) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized. Admin access required.", {
        status: 401,
      });
    }

    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;

    // Server-side pagination.
    const pagination = getPagination(searchParams);

    // Server-side search by name, email and mobile.
    const searchFilter = buildSearch(searchParams, {
      fields: ["name", "email"],
      phoneFields: ["mobile.internationalNumber"],
    });

    const [total, delegateDocuments] = await Promise.all([
      Delegate.countDocuments(searchFilter),

      Delegate.find(searchFilter)
        .select("name email mobile certificates createdAt updatedAt")
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),
    ]);

    const delegates = (
      delegateDocuments as unknown as DelegateDocument[]
    ).map(formatDelegate);

    return apiSuccess(
      {
        delegates,
        pagination: buildPaginationMeta(
          total,
          pagination.page,
          pagination.limit,
        ),
      },
      {
        message: "Delegates fetched successfully.",
      },
    );
  } catch (error) {
    console.error("[ADMIN_GET_DELEGATES_ERROR]", error);

    return apiError(
      "Unable to retrieve delegates. Please try again later.",
      { status: 500 },
    );
  }
}

// =========================================================
// POST - CREATE DELEGATE
// =========================================================

export async function POST(request: NextRequest) {
  try {
    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized. Admin access required.", {
        status: 401,
      });
    }

    const body: unknown = await request.json();

    const validation = createDelegateSchema.safeParse(body);

    if (!validation.success) {
      const errors: Record<string, string[]> = {};

      for (const issue of validation.error.issues) {
        const field = issue.path.join(".") || "body";

        errors[field] ??= [];
        errors[field].push(issue.message);
      }

      return apiError("Please check the submitted delegate details.", {
        status: 422,
        errors,
      });
    }

    const input = validation.data;

    await connectToDatabase();

    // Normalize email.
    const { email } = normalizeEmail(input.email);

    // Validate certificate keys and title requirements.
    const certificateEntries = Object.entries(
      input.certificates ?? {},
    );

    for (const [key, value] of certificateEntries) {
      const certificate = getCertificateByKey(key);

      if (!certificate) {
        return apiError(
          `Unknown certificate key: ${key}.`,
          { status: 422 },
        );
      }

      if (
        value.isEligible &&
        certificate.requiresPaperTitle &&
        !value.paperTitle?.trim()
      ) {
        return apiError(
          `Paper title is required for ${certificate.name}.`,
          { status: 422 },
        );
      }
    }

    // Normalize optional mobile number.
    let mobile:
      | {
          countryCode: string;
          nationalNumber: string;
          internationalNumber: string;
        }
      | undefined;

    if (input.mobile) {
      try {
        const normalized = normalizeMobileNumber(input.mobile);

        mobile = {
          countryCode: normalized.countryCode,
          nationalNumber: normalized.nationalNumber,
          internationalNumber: normalized.internationalNumber,
        };
      } catch {
        return apiError("Please provide a valid mobile number.", {
          status: 422,
        });
      }
    }

    // Prepare independent certificate records.
    const certificates = Object.fromEntries(
      certificateEntries.map(([key, value]) => [
        key,
        {
          isEligible: value.isEligible,
          ...(value.paperTitle?.trim()
            ? {
                data: {
                  paperTitle: value.paperTitle.trim(),
                },
              }
            : {}),
          isDownloaded: false,
          downloadCount: 0,
          downloadHistory: [],
        },
      ]),
    );

    const delegate = await Delegate.create({
      name: input.name,
      email,
      ...(mobile ? { mobile } : {}),
      certificates,
    });

    return apiSuccess(
      {
        delegate: {
          id: String(delegate._id),
          name: delegate.name,
          email: delegate.email,
          mobile: delegate.mobile ?? null,
          certificates: formatDelegate(
            delegate.toObject() as DelegateDocument,
          ).certificates,
          createdAt: delegate.createdAt,
        },
      },
      {
        status: 201,
        message: "Delegate created successfully.",
      },
    );
  } catch (error) {
    // Handle unique email/mobile index conflicts.
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      const duplicateField = Object.keys(
        error.keyPattern ?? {},
      )[0];

      const message =
        duplicateField === "email"
          ? "A delegate with this email address already exists."
          : duplicateField === "mobile.internationalNumber"
            ? "A delegate with this mobile number already exists."
            : "A delegate with these details already exists.";

      return apiError(message, { status: 409 });
    }

    console.error("[ADMIN_CREATE_DELEGATE_ERROR]", error);

    return apiError(
      "Unable to create delegate. Please try again later.",
      { status: 500 },
    );
  }
}
