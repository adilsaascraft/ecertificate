
import { NextRequest } from "next/server";

import { connectToDatabase } from "@/lib/db/mongodb";
import { getAuthenticatedDelegate } from "@/lib/helpers/auth";
import { apiSuccess, apiError } from "@/lib/helpers/api-response";

import Delegate from "@/models/delegate.model";
import { CERTIFICATES } from "@/lib/config/certificates";


export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate delegate.
    const authenticatedDelegate = getAuthenticatedDelegate(request);

    if (!authenticatedDelegate) {
      return apiError("Unauthorized. Please login again.", {
        status: 401,
      });
    }

    // 2. Connect to MongoDB.
    await connectToDatabase();

    // 3. Fetch delegate certificate records.
    const delegate = await Delegate.findById(
      authenticatedDelegate.delegateId,
    )
      .select("certificates")
      .lean();

    if (!delegate) {
      return apiError("Delegate account not found.", {
        status: 404,
      });
    }

    // 4. Normalize Mongoose Map or plain object.
    const rawCertificates = delegate.certificates;

    const certificateRecords =
      rawCertificates instanceof Map
        ? Object.fromEntries(rawCertificates.entries())
        : rawCertificates && typeof rawCertificates === "object"
          ? (rawCertificates as Record<string, unknown>)
          : {};

    // 5. Return only eligible certificates.
    const eligibleCertificates = CERTIFICATES.flatMap(
      (certificate) => {
        const record = certificateRecords[certificate.key];

        if (!record || typeof record !== "object") {
          return [];
        }

        const certificateRecord = record as {
          isEligible?: boolean;
          data?: {
            paperTitle?: string;
          };
          isDownloaded?: boolean;
          downloadCount?: number;
          firstDownloadedAt?: Date;
          lastDownloadedAt?: Date;
        };

        if (certificateRecord.isEligible !== true) {
          return [];
        }

        return [
          {
            key: certificate.key,
            name: certificate.name,
            description: certificate.description,
            requiresPaperTitle: certificate.requiresPaperTitle,
            paperTitle:
              certificateRecord.data?.paperTitle ?? null,
            isDownloaded:
              certificateRecord.isDownloaded ?? false,
            downloadCount:
              certificateRecord.downloadCount ?? 0,
            firstDownloadedAt:
              certificateRecord.firstDownloadedAt ?? null,
            lastDownloadedAt:
              certificateRecord.lastDownloadedAt ?? null,
          },
        ];
      },
    );

    // 6. Return response.
    return apiSuccess(
      {
        certificates: eligibleCertificates,
        totalCertificates: eligibleCertificates.length,
      },
      {
        message: "Eligible certificates fetched successfully.",
      },
    );
  } catch (error) {
    console.error("[GET_CERTIFICATES_ERROR]", error);

    return apiError(
      "Unable to retrieve certificates. Please try again later.",
      { status: 500 },
    );
  }
}
