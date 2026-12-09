
import { NextRequest } from "next/server";
import { parse } from "csv-parse/sync";

import {connectToDatabase} from "@/lib/db/mongodb";
import { apiError, apiSuccess } from "@/lib/helpers/api-response";
import { isAdminAuthenticated } from "@/lib/helpers/admin-auth";
import { normalizeEmail } from "@/lib/helpers/normalize-email";
import { normalizeMobileNumber } from "@/lib/helpers/normalize-mobile";

import Delegate from "@/models/delegate.model";

import { CERTIFICATES } from "@/lib/config/certificates";


const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_ERROR_DETAILS = 100;

type CSVRow = Record<string, string>;

interface ImportError {
  row: number;
  email?: string;
  message: string;
}

interface ImportSummary {
  totalRows: number;
  imported: number;
  skipped: number;
  failed: number;
  errors: ImportError[];
}

// =========================================================
// CSV HELPERS
// =========================================================

function parseBoolean(value: string | undefined): boolean | null {
  if (value === undefined || value.trim() === "") {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  if (normalized === "true") return true;
  if (normalized === "false") return false;

  return null;
}

function addError(
  summary: ImportSummary,
  error: ImportError,
) {
  summary.failed += 1;

  if (summary.errors.length < MAX_ERROR_DETAILS) {
    summary.errors.push(error);
  }
}

function getPaperTitleColumn(key: string) {
  return `${key}PaperTitle`;
}

// =========================================================
// POST - IMPORT DELEGATES FROM CSV
// =========================================================

export async function POST(request: NextRequest) {
  try {
    // -----------------------------------------------------
    // ADMIN AUTHENTICATION
    // -----------------------------------------------------

    if (!isAdminAuthenticated(request)) {
      return apiError("Unauthorized access.", {
        status: 401,
      });
    }

    // -----------------------------------------------------
    // READ CSV FILE
    // -----------------------------------------------------

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return apiError("Please upload a CSV file.", {
        status: 400,
      });
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return apiError("Only CSV files are allowed.", {
        status: 400,
      });
    }

    if (file.size === 0) {
      return apiError("The uploaded CSV file is empty.", {
        status: 400,
      });
    }

    if (file.size > MAX_FILE_SIZE) {
      return apiError("CSV file size cannot exceed 10 MB.", {
        status: 413,
      });
    }

    const csvText = await file.text();

    let rows: CSVRow[];

    try {
      rows = parse(csvText, {
        columns: (headers: string[]) =>
          headers.map((header) => header.trim()),
        bom: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: false,
      }) as CSVRow[];
    } catch {
      return apiError(
        "Unable to read CSV. Please check its formatting and try again.",
        { status: 400 },
      );
    }

    if (rows.length === 0) {
      return apiError("The CSV file contains no delegate records.", {
        status: 400,
      });
    }

    // -----------------------------------------------------
    // VALIDATE CSV HEADERS
    // -----------------------------------------------------

    const headers = Object.keys(rows[0]);

    const requiredHeaders = ["name", "email"];

    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header),
    );

    if (missingHeaders.length > 0) {
      return apiError(
        `Missing required CSV columns: ${missingHeaders.join(", ")}`,
        { status: 422 },
      );
    }

    const missingCertificateHeaders = CERTIFICATES
      .filter((certificate) => !headers.includes(certificate.key))
      .map((certificate) => certificate.key);

    if (missingCertificateHeaders.length > 0) {
      return apiError(
        `Missing certificate permission columns: ${missingCertificateHeaders.join(", ")}`,
        { status: 422 },
      );
    }

    // -----------------------------------------------------
    // CONNECT DATABASE
    // -----------------------------------------------------

    await connectToDatabase();

    const summary: ImportSummary = {
      totalRows: rows.length,
      imported: 0,
      skipped: 0,
      failed: 0,
      errors: [],
    };

    // Avoid importing the same email more than once
    // within this CSV file.
    const processedEmails = new Set<string>();

    // -----------------------------------------------------
    // PROCESS CSV ROWS
    // -----------------------------------------------------

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const rowNumber = index + 2;

      const rawName = row.name?.trim();
      const rawEmail = row.email?.trim();

      if (!rawName || !rawEmail) {
        addError(summary, {
          row: rowNumber,
          message: "Name and email are required.",
        });

        continue;
      }

      if (rawName.length < 2 || rawName.length > 150) {
        addError(summary, {
          row: rowNumber,
          email: rawEmail,
          message: "Name must contain between 2 and 150 characters.",
        });

        continue;
      }

      // ---------------------------------------------------
      // NORMALIZE EMAIL
      // ---------------------------------------------------

      const normalizedEmail = normalizeEmail(rawEmail);

      if (!normalizedEmail) {
        addError(summary, {
          row: rowNumber,
          email: rawEmail,
          message: "Invalid email address.",
        });

        continue;
      }

      const email = normalizedEmail.email;

      if (processedEmails.has(email)) {
        summary.skipped += 1;
        continue;
      }

      processedEmails.add(email);

      // ---------------------------------------------------
      // BUILD CERTIFICATE RECORDS
      // ---------------------------------------------------

      let certificateValidationFailed = false;

      const certificateRecords: Record<
        string,
        {
          isEligible: boolean;
          data: {
            paperTitle: string;
          };
          isDownloaded: boolean;
          downloadCount: number;
          firstDownloadedAt: null;
          lastDownloadedAt: null;
          downloadHistory: never[];
        }
      > = {};

      for (const certificate of CERTIFICATES) {
        const permission = parseBoolean(row[certificate.key]);

        if (permission === null) {
          addError(summary, {
            row: rowNumber,
            email,
            message: `Invalid or missing permission value for ${certificate.key}. Use true or false.`,
          });

          certificateValidationFailed = true;
          break;
        }

        const paperTitle =
          row[getPaperTitleColumn(certificate.key)]?.trim() ?? "";

        if (
          permission &&
          certificate.requiresPaperTitle &&
          !paperTitle
        ) {
          addError(summary, {
            row: rowNumber,
            email,
            message: `${certificate.name} requires a paper title in the ${getPaperTitleColumn(certificate.key)} column.`,
          });

          certificateValidationFailed = true;
          break;
        }

        certificateRecords[certificate.key] = {
          isEligible: permission,
          data: {
            paperTitle,
          },
          isDownloaded: false,
          downloadCount: 0,
          firstDownloadedAt: null,
          lastDownloadedAt: null,
          downloadHistory: [],
        };
      }

      if (certificateValidationFailed) {
        continue;
      }

      // ---------------------------------------------------
      // NORMALIZE OPTIONAL MOBILE NUMBER
      // ---------------------------------------------------

      let mobile:
        | {
            countryCode: string;
            nationalNumber: string;
            internationalNumber: string;
          }
        | undefined;

      const rawMobile = row.mobile?.trim();

      if (rawMobile) {
        const countryCode = row.countryCode?.trim() || "+91";

        const normalizedMobile = normalizeMobileNumber({
          countryCode,
          nationalNumber: rawMobile,
        });

        if (!normalizedMobile) {
          addError(summary, {
            row: rowNumber,
            email,
            message: "Invalid mobile number.",
          });

          continue;
        }

        mobile = {
          countryCode: normalizedMobile.countryCode,
          nationalNumber: normalizedMobile.nationalNumber,
          internationalNumber: normalizedMobile.internationalNumber,
        };
      }

      // ---------------------------------------------------
      // CREATE DELEGATE
      // ---------------------------------------------------

      try {
        await Delegate.create({
          name: rawName,
          email,
          ...(mobile ? { mobile } : {}),
          certificates: certificateRecords,
        });

        summary.imported += 1;
      } catch (error) {
        // Existing email or mobile unique index.
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === 11000
        ) {
          const duplicateError = error as {
            keyPattern?: Record<string, number>;
          };

          if (duplicateError.keyPattern?.email) {
            summary.skipped += 1;
            continue;
          }

          addError(summary, {
            row: rowNumber,
            email,
            message: "A delegate with this mobile number already exists.",
          });

          continue;
        }

        console.error(
          `Delegate import failed at CSV row ${rowNumber}:`,
          error,
        );

        addError(summary, {
          row: rowNumber,
          email,
          message: "Unable to import this delegate.",
        });
      }
    }

    // -----------------------------------------------------
    // RESPONSE
    // -----------------------------------------------------

    return apiSuccess(summary, {
      message: "CSV import processing completed.",
    });
  } catch (error) {
    console.error("Admin CSV import error:", error);

    return apiError("Unable to process the CSV import.", {
      status: 500,
    });
  }
}
