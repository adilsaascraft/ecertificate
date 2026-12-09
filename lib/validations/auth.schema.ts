
import { z } from "zod";

// =========================================================
// EMAIL OTP VALIDATION
// =========================================================

export const emailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Please enter a valid email address.")
    .transform((value) => value.toLowerCase()),
});

// =========================================================
// MOBILE OTP VALIDATION
// =========================================================

export const mobileOtpSchema = z.object({
  countryCode: z
    .string()
    .trim()
    .regex(/^\+\d{1,4}$/, "Please select a valid country code."),

  nationalNumber: z
    .string()
    .trim()
    .regex(/^\d{6,14}$/, "Please enter a valid mobile number."),
});

// =========================================================
// VERIFY OTP VALIDATION
// =========================================================

export const verifyOtpSchema = z.object({
  channel: z.enum(["email", "mobile"]),

  identifier: z
    .string()
    .trim()
    .min(1, "Email address or mobile number is required."),

  otp: z
    .string()
    .trim()
    .length(6, "OTP must be exactly 6 digits.")
    .regex(/^\d{6}$/, "OTP must contain only numbers."),
});

// =========================================================
// INFERRED TYPES
// =========================================================

export type EmailOtpFormValues = z.infer<typeof emailOtpSchema>;

export type MobileOtpFormValues = z.infer<typeof mobileOtpSchema>;

export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>;
