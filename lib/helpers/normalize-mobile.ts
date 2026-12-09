
import "server-only";

import { parsePhoneNumberFromString } from "libphonenumber-js";

// ============================================================
// TYPES
// ============================================================

export interface NormalizeMobileInput {
  countryCode: string;
  nationalNumber: string;
}

export interface NormalizedMobile {
  countryCode: string;
  nationalNumber: string;
  internationalNumber: string;
  e164: string;
  country?: string;
}

// ============================================================
// NORMALIZE MOBILE NUMBER
// ============================================================

/**
 * Validates and normalizes an international mobile number.
 *
 * Input:
 * {
 *   countryCode: "+91",
 *   nationalNumber: "9876543210"
 * }
 *
 * Output:
 * {
 *   countryCode: "+91",
 *   nationalNumber: "9876543210",
 *   internationalNumber: "919876543210",
 *   e164: "+919876543210",
 *   country: "IN"
 * }
 *
 * The internationalNumber field is used by SMS Gateway Hub.
 */
export function normalizeMobileNumber({
  countryCode,
  nationalNumber,
}: NormalizeMobileInput): NormalizedMobile {
  // ----------------------------------------------------------
  // Validate country code
  // ----------------------------------------------------------

  if (
    typeof countryCode !== "string" ||
    !/^\+[1-9]\d{0,2}$/.test(countryCode.trim())
  ) {
    throw new Error("Please select a valid country calling code.");
  }

  // ----------------------------------------------------------
  // Validate national number
  // ----------------------------------------------------------

  if (
    typeof nationalNumber !== "string" ||
    !/^\d+$/.test(nationalNumber.trim())
  ) {
    throw new Error("Mobile number must contain digits only.");
  }

  const cleanCountryCode = countryCode.trim();
  const cleanNationalNumber = nationalNumber.trim();

  // ----------------------------------------------------------
  // Validate total international number length
  // ----------------------------------------------------------

  const completeNumber =
    cleanCountryCode + cleanNationalNumber;

  const totalDigits = completeNumber.replace(/\D/g, "").length;

  if (totalDigits < 8 || totalDigits > 15) {
    throw new Error(
      "International mobile number must contain between 8 and 15 digits, including the country calling code."
    );
  }

  // ----------------------------------------------------------
  // Parse and validate using international numbering rules
  // ----------------------------------------------------------

  const phoneNumber = parsePhoneNumberFromString(completeNumber);

if (!phoneNumber) {
  throw new Error("Unable to validate the mobile number.");
}

  if (!phoneNumber || !phoneNumber.isValid()) {
    throw new Error(
      "Please enter a valid mobile number for the selected country."
    );
  }

  // Ensure the parsed calling code matches the selected code.
  if (`+${phoneNumber.countryCallingCode}` !== cleanCountryCode) {
    throw new Error(
      "The mobile number does not match the selected country code."
    );
  }

  // ----------------------------------------------------------
  // Return normalized values
  // ----------------------------------------------------------

  return {
    countryCode: `+${phoneNumber.countryCallingCode}`,
    nationalNumber: phoneNumber.nationalNumber,
    internationalNumber: phoneNumber.number.slice(1),
    e164: phoneNumber.number,
    country: phoneNumber.country,
  };
}

// ============================================================
// CHECK MOBILE NUMBER VALIDITY
// ============================================================

/**
 * Returns true if the supplied country code and number
 * form a valid international mobile number.
 */
export function isValidMobileNumber(
  input: NormalizeMobileInput
): boolean {
  try {
    normalizeMobileNumber(input);
    return true;
  } catch {
    return false;
  }
}
