
import { NextRequest } from "next/server";

import { sendEmailOTP, OTPServiceError } from "@/services/otp.service";
import { apiSuccess, apiError } from "@/lib/helpers/api-response";
import { normalizeEmail } from "@/lib/helpers/normalize-email";


export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("email" in body) ||
      typeof body.email !== "string"
    ) {
      return apiError("Please provide a valid email address.", {
        status: 422,
      });
    }

    const { email } = normalizeEmail(body.email);

    const result = await sendEmailOTP(email);

    return apiSuccess(
      {
        channel: result.channel,
        expiresInSeconds: result.expiresInSeconds,
        resendAvailableInSeconds: result.resendAvailableInSeconds,
      },
      {
        message: "OTP sent successfully to your email address.",
      },
    );
  } catch (error) {
    if (error instanceof OTPServiceError) {
      return apiError(error.message, {
        status: error.statusCode,
      });
    }

    if (error instanceof SyntaxError) {
      return apiError("Invalid JSON request body.", {
        status: 400,
      });
    }

    console.error("[SEND_EMAIL_OTP_ERROR]", error);

    return apiError("Unable to send OTP. Please try again later.", {
      status: 500,
    });
  }
}
