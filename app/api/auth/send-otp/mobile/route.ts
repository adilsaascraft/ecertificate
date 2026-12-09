
import { NextRequest } from "next/server";

import {
  sendMobileOTP,
  OTPServiceError,
} from "@/services/otp.service";

import {
  apiSuccess,
  apiError,
} from "@/lib/helpers/api-response";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("countryCode" in body) ||
      !("nationalNumber" in body) ||
      typeof body.countryCode !== "string" ||
      typeof body.nationalNumber !== "string"
    ) {
      return apiError(
        "Please provide a valid country code and mobile number.",
        { status: 422 },
      );
    }

    const result = await sendMobileOTP({
      countryCode: body.countryCode,
      nationalNumber: body.nationalNumber,
    });

    return apiSuccess(
      {
        channel: result.channel,
        expiresInSeconds: result.expiresInSeconds,
        resendAvailableInSeconds: result.resendAvailableInSeconds,
      },
      {
        message: "OTP sent successfully to your mobile number.",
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

    console.error("[SEND_MOBILE_OTP_ERROR]", error);

    return apiError(
      "Unable to send OTP. Please try again later.",
      { status: 500 },
    );
  }
}
