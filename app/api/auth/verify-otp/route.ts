
import { NextRequest } from "next/server";

import {
  verifyDelegateOTP,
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
      !("channel" in body) ||
      !("identifier" in body) ||
      !("otp" in body) ||
      typeof body.channel !== "string" ||
      typeof body.identifier !== "string" ||
      typeof body.otp !== "string"
    ) {
      return apiError(
        "Please provide a valid channel, identifier and OTP.",
        { status: 422 },
      );
    }

    if (body.channel !== "email" && body.channel !== "mobile") {
      return apiError("Invalid OTP channel.", {
        status: 422,
      });
    }

    if (!body.identifier.trim()) {
      return apiError("Please provide your email or mobile number.", {
        status: 422,
      });
    }

    if (!/^\d{6}$/.test(body.otp)) {
      return apiError("Please enter a valid 6-digit OTP.", {
        status: 422,
      });
    }

    const result = await verifyDelegateOTP({
      channel: body.channel,
      identifier: body.identifier,
      otp: body.otp,
    });

    return apiSuccess(
      {
        token: result.token,
        delegateId: result.delegateId,
      },
      {
        message: "Login successful.",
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

    console.error("[VERIFY_OTP_ERROR]", error);

    return apiError(
      "Unable to verify OTP. Please try again later.",
      { status: 500 },
    );
  }
}
