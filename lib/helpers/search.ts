
export interface SearchOptions {
  fields: readonly string[];
  phoneFields?: readonly string[];
  maxLength?: number;
}

export interface MongoSearchFilter {
  $or?: Array<
    Record<
      string,
      {
        $regex: string;
        $options: "i";
      }
    >
  >;
}

// ============================================================
// CONFIGURATION
// ============================================================

const DEFAULT_MAX_SEARCH_LENGTH = 100;

// ============================================================
// ESCAPE REGEX CHARACTERS
// ============================================================

/**
 * Escapes special regex characters so user input is
 * always treated as literal search text.
 */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ============================================================
// BUILD SEARCH FILTER
// ============================================================

/**
 * Creates a MongoDB $or search filter from URL parameters.
 *
 * Only explicitly supplied fields are searched.
 * Never pass field names directly from user input.
 *
 * Usage:
 * buildSearch(searchParams, {
 *   fields: ["name", "email"],
 *   phoneFields: ["mobile.internationalNumber"],
 * });
 */
export function buildSearch(
  searchParams: URLSearchParams,
  options: SearchOptions
): MongoSearchFilter {
  const {
    fields,
    phoneFields = [],
    maxLength = DEFAULT_MAX_SEARCH_LENGTH,
  } = options;

  const search = searchParams.get("search")?.trim();

  if (!search || !fields.length && !phoneFields.length) {
    return {};
  }

  if (
    !Number.isInteger(maxLength) ||
    maxLength < 1 ||
    maxLength > 500
  ) {
    throw new Error("Invalid maximum search length.");
  }

  const normalizedSearch = search.slice(0, maxLength);

  const escapedSearch = escapeRegex(normalizedSearch);

  const conditions: MongoSearchFilter["$or"] = [];

  // Search text fields.
  for (const field of fields) {
    if (!field.trim()) continue;

    conditions.push({
      [field]: {
        $regex: escapedSearch,
        $options: "i",
      },
    });
  }

  // Search phone fields using digits only.
  const phoneDigits = normalizedSearch.replace(/\D/g, "");

  if (phoneDigits.length > 0) {
    const escapedPhone = escapeRegex(phoneDigits);

    for (const field of phoneFields) {
      if (!field.trim()) continue;

      conditions.push({
        [field]: {
          $regex: escapedPhone,
          $options: "i",
        },
      });
    }
  }

  return conditions.length > 0
    ? { $or: conditions }
    : {};
}
