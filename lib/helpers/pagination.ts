
export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

// ============================================================
// CONFIGURATION
// ============================================================

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// ============================================================
// QUERY PARAMETER PARSER
// ============================================================

function parsePositiveInteger(
  value: string | null,
  fallback: number
): number {
  if (!value || !/^\d+$/.test(value.trim())) {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

// ============================================================
// GET PAGINATION PARAMETERS
// ============================================================

/**
 * Reads pagination parameters from URLSearchParams.
 *
 * Usage:
 * getPagination(request.nextUrl.searchParams)
 */
export function getPagination(
  searchParams: URLSearchParams
): PaginationParams {
  const page = parsePositiveInteger(
    searchParams.get("page"),
    DEFAULT_PAGE
  );

  const requestedLimit = parsePositiveInteger(
    searchParams.get("limit"),
    DEFAULT_LIMIT
  );

  const limit = Math.min(requestedLimit, MAX_LIMIT);

  const skip = (page - 1) * limit;

  if (!Number.isSafeInteger(skip)) {
    throw new Error("Pagination offset exceeds the supported range.");
  }

  return {
    page,
    limit,
    skip,
  };
}

// ============================================================
// BUILD PAGINATION METADATA
// ============================================================

/**
 * Builds pagination metadata for API responses.
 */
export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number
): PaginationMeta {
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new Error("Pagination total must be a non-negative integer.");
  }

  if (!Number.isSafeInteger(page) || page < 1) {
    throw new Error("Pagination page must be a positive integer.");
  }

  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > MAX_LIMIT
  ) {
    throw new Error(`Pagination limit must be between 1 and ${MAX_LIMIT}.`);
  }

  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasPreviousPage: page > 1,
    hasNextPage: page < totalPages,
  };
}
