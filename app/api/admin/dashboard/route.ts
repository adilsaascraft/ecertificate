
import { NextRequest } from "next/server";

import { connectToDatabase } from "@/lib/db/mongodb";
import { isAdminAuthenticated } from "@/lib/helpers/admin-auth";
import { apiSuccess, apiError } from "@/lib/helpers/api-response";

import {
  getPagination,
  buildPaginationMeta,
} from "@/lib/helpers/pagination";

import { buildSearch } from "@/lib/helpers/search";

import Delegate from "@/models/delegate.model";

import {
  CERTIFICATES,
  type CertificateConfig,
} from "@/lib/config/certificates";


// =========================================================
// TYPES
// =========================================================

interface CertificateRecord {
  isEligible?: boolean;
  isDownloaded?: boolean;
  downloadCount?: number;
}

interface DelegateDocument {
  _id: unknown;
  name: string;
  email: string;
  mobile?: {
    countryCode?: string;
    nationalNumber?: string;
    internationalNumber?: string;
  } | null;
  certificates?:
    | Map<string, CertificateRecord>
    | Record<string, CertificateRecord>;
  createdAt: Date;
}

interface CertificateStats {
  _id: string;
  eligibleDelegates: number;
  downloadedDelegates: number;
  totalDownloads: number;
}

interface CertificateSummary {
  key: string;
  name: string;
  description: string;
  requiresPaperTitle: boolean;
  titleLabel: string | null;
  titlePlaceholder: string | null;
  eligibleDelegates: number;
  downloadedDelegates: number;
  totalDownloads: number;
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

// =========================================================
// GET DASHBOARD
// =========================================================

export async function GET(request: NextRequest) {
  try {
    // -----------------------------------------------------
    // 1. ADMIN AUTHENTICATION
    // -----------------------------------------------------

    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized. Admin access required.", {
        status: 401,
      });
    }

    // -----------------------------------------------------
    // 2. DATABASE CONNECTION
    // -----------------------------------------------------

    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;

    // -----------------------------------------------------
    // 3. PAGINATION
    // -----------------------------------------------------

    const pagination = getPagination(searchParams);

    // -----------------------------------------------------
    // 4. SERVER-SIDE SEARCH
    // -----------------------------------------------------

    const searchFilter = buildSearch(searchParams, {
      fields: ["name", "email"],
      phoneFields: ["mobile.internationalNumber"],
    });

    // -----------------------------------------------------
    // 5. FETCH GLOBAL STATISTICS
    // -----------------------------------------------------

    const totalDelegatesPromise = Delegate.countDocuments();

    const certificateStatsPromise =
      Delegate.aggregate<CertificateStats>([
        {
          $project: {
            certificateEntries: {
              $objectToArray: {
                $ifNull: ["$certificates", {}],
              },
            },
          },
        },
        {
          $unwind: "$certificateEntries",
        },
        {
          $group: {
            _id: "$certificateEntries.k",

            eligibleDelegates: {
              $sum: {
                $cond: [
                  {
                    $eq: [
                      "$certificateEntries.v.isEligible",
                      true,
                    ],
                  },
                  1,
                  0,
                ],
              },
            },

            downloadedDelegates: {
              $sum: {
                $cond: [
                  {
                    $eq: [
                      "$certificateEntries.v.isDownloaded",
                      true,
                    ],
                  },
                  1,
                  0,
                ],
              },
            },

            totalDownloads: {
              $sum: {
                $ifNull: [
                  "$certificateEntries.v.downloadCount",
                  0,
                ],
              },
            },
          },
        },
      ]);

    // -----------------------------------------------------
    // 6. FETCH PAGINATED DELEGATES
    // -----------------------------------------------------

    const totalPromise = Delegate.countDocuments(searchFilter);

    const delegatesPromise = Delegate.find(searchFilter)
      .select("name email mobile certificates createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean();

    // -----------------------------------------------------
    // 7. EXECUTE DATABASE QUERIES
    // -----------------------------------------------------

    const [
      totalDelegates,
      certificateStats,
      total,
      delegateDocuments,
    ] = await Promise.all([
      totalDelegatesPromise,
      certificateStatsPromise,
      totalPromise,
      delegatesPromise,
    ]);

    // -----------------------------------------------------
    // 8. MAP CERTIFICATE STATISTICS
    // -----------------------------------------------------

    const statsMap = new Map(
      certificateStats.map((stat) => [stat._id, stat]),
    );

    const certificates: CertificateSummary[] = CERTIFICATES.map(
      (certificate: CertificateConfig) => {
        const stats = statsMap.get(certificate.key);

        return {
          key: certificate.key,
          name: certificate.name,
          description: certificate.description,
          requiresPaperTitle: certificate.requiresPaperTitle,
          titleLabel: certificate.titleLabel ?? null,
          titlePlaceholder: certificate.titlePlaceholder ?? null,

          eligibleDelegates: stats?.eligibleDelegates ?? 0,
          downloadedDelegates: stats?.downloadedDelegates ?? 0,
          totalDownloads: stats?.totalDownloads ?? 0,
        };
      },
    );

    // -----------------------------------------------------
    // 9. OVERALL STATISTICS
    // -----------------------------------------------------

    const totalEligibleCertificates = certificates.reduce(
      (sum, certificate) =>
        sum + certificate.eligibleDelegates,
      0,
    );

    const totalDownloadedCertificates = certificates.reduce(
      (sum, certificate) =>
        sum + certificate.downloadedDelegates,
      0,
    );

    const totalDownloads = certificates.reduce(
      (sum, certificate) =>
        sum + certificate.totalDownloads,
      0,
    );

    const stats = {
      overview: {
        totalDelegates,
        totalCertificateTypes: certificates.length,
        totalEligibleCertificates,
        totalDownloadedCertificates,
        totalDownloads,
      },
      certificates,
    };

    // -----------------------------------------------------
    // 10. PREPARE PAGINATED DELEGATES
    // -----------------------------------------------------

    const delegates = (
      delegateDocuments as unknown as DelegateDocument[]
    ).map((delegate) => {
      const records = getCertificateRecords(
        delegate.certificates,
      );

      const eligibleCertificates = CERTIFICATES.flatMap(
        (certificate) => {
          const record = records[certificate.key];

          if (record?.isEligible !== true) {
            return [];
          }

          return [
            {
              key: certificate.key,
              name: certificate.name,
              isDownloaded: record.isDownloaded ?? false,
              downloadCount: record.downloadCount ?? 0,
            },
          ];
        },
      );

      const delegateTotalDownloads = eligibleCertificates.reduce(
        (sum, certificate) =>
          sum + certificate.downloadCount,
        0,
      );

      return {
        id: String(delegate._id),
        name: delegate.name,
        email: delegate.email,
        mobile: delegate.mobile ?? null,
        createdAt: delegate.createdAt,

        eligibleCertificateCount:
          eligibleCertificates.length,

        downloadedCertificateCount:
          eligibleCertificates.filter(
            (certificate) => certificate.isDownloaded,
          ).length,

        totalDownloads: delegateTotalDownloads,
        eligibleCertificates,
      };
    });

    // -----------------------------------------------------
    // 11. PAGINATION METADATA
    // -----------------------------------------------------

    const paginationMeta = buildPaginationMeta(
      total,
      pagination.page,
      pagination.limit,
    );

    // -----------------------------------------------------
    // 12. RESPONSE
    // -----------------------------------------------------

    return apiSuccess(
      {
        stats,
        delegates,
        pagination: paginationMeta,
      },
      {
        message: "Dashboard data fetched successfully.",
      },
    );
  } catch (error) {
    console.error("[ADMIN_DASHBOARD_ERROR]", error);

    return apiError(
      "Unable to retrieve dashboard data. Please try again later.",
      { status: 500 },
    );
  }
}
