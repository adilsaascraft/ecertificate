
import "server-only";

// ============================================================
// TYPES
// ============================================================

export interface SendOTPSMSResult {
  success: true;
  jobId?: string;
  messageId?: string;
  message: string;
}

interface SMSGatewayResponse {
  ErrorCode?: string;
  ErrorMessage?: string;
  JobId?: string;
  MessageData?: Array<{
    Number?: string;
    MessageId?: string;
  }>;
}

interface SendOTPSMSOptions {
  mobile: string;
  otp: string;
}

// ============================================================
// CONFIGURATION
// ============================================================

const SMS_GATEWAY_URL =
  "https://www.smsgatewayhub.com/api/mt/SendSMS";

const SMS_SENDER_ID = "SAASOE";
const SMS_CHANNEL = "2";
const SMS_ROUTE = "1";

const REQUEST_TIMEOUT_MS = 15_000;

// ============================================================
// ENVIRONMENT VALIDATION
// ============================================================

function getSMSConfig() {
  const apiKey = process.env.SMS_GATEWAY_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("SMS Gateway API key is not configured.");
  }

  return { apiKey };
}

// ============================================================
// MOBILE NUMBER NORMALIZATION
// ============================================================

function normalizeMobileNumber(mobile: string): string {
  if (typeof mobile !== "string") {
    throw new Error("A valid mobile number is required.");
  }

  const normalized = mobile.trim();

  if (!/^\d{8,15}$/.test(normalized)) {
    throw new Error(
      "Mobile number must contain 8 to 15 digits, including its country code, without +.",
    );
  }

  return normalized;
}

// ============================================================
// SEND OTP SMS
// ============================================================

export async function sendOTPSMS({
  mobile,
  otp,
}: SendOTPSMSOptions): Promise<SendOTPSMSResult> {
  if (!/^\d{6}$/.test(otp)) {
    throw new Error("A valid 6-digit OTP is required.");
  }

  const config = getSMSConfig();
  const mobileNumber = normalizeMobileNumber(mobile);

  // Must match the approved DLT template exactly.
  const message =
    `Login OTP for AROICON 2026 Registration is ${otp}. ` +
    "Do not share this OTP to anyone for security reasons. - SaaScraft Studio";

  const params = new URLSearchParams({
    APIKey: config.apiKey,
    senderid: SMS_SENDER_ID,
    channel: SMS_CHANNEL,
    DCS: "0",
    flashsms: "0",
    number: mobileNumber,
    text: message,
    route: SMS_ROUTE,
  });

  try {
    const response = await fetch(
      `${SMS_GATEWAY_URL}?${params.toString()}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: "no-store",
      },
    );

    const responseText = await response.text();

    let result: SMSGatewayResponse;

    try {
      result = JSON.parse(responseText) as SMSGatewayResponse;
    } catch {
      throw new Error("SMS Gateway returned an invalid response.");
    }

    if (!response.ok) {
      console.error("SMS Gateway HTTP error:", {
        status: response.status,
      });

      throw new Error("SMS Gateway request failed.");
    }

    if (result.ErrorCode !== "000") {
      console.error("SMS Gateway rejected the request:", {
        errorCode: result.ErrorCode ?? "UNKNOWN",
        errorMessage: result.ErrorMessage ?? "Unknown provider error",
      });

      throw new Error(
        "SMS Gateway rejected the OTP request. Please try again later.",
      );
    }

    return {
      success: true,
      jobId: result.JobId,
      messageId: result.MessageData?.[0]?.MessageId,
      message: "OTP SMS request accepted successfully.",
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("SMS Gateway")
    ) {
      throw error;
    }

    if (error instanceof Error && error.name === "TimeoutError") {
      console.error("SMS Gateway request timed out.");

      throw new Error("SMS service timed out. Please try again.");
    }

    console.error(
      "SMS delivery request failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    throw new Error(
      "Unable to send OTP SMS. Please try again later.",
    );
  }
}
