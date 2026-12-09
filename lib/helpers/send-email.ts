
import "server-only";

import { SendMailClient } from "zeptomail";

// ============================================================
// TYPES
// ============================================================

export type EmailMergeInfo = Record<
  string,
  string | number | boolean | null
>;

interface SendEmailOptions {
  to: string;
  name?: string;
  templateKey: string;
  mergeInfo: EmailMergeInfo;
}

// ============================================================
// CONFIGURATION
// ============================================================

const DEFAULT_SENDER_NAME = "AROICON 2026";

function getEmailClient() {
  const url = process.env.ZEPTO_URL?.trim();
  const token = process.env.ZEPTO_TOKEN?.trim();

  if (!url || !token) {
    throw new Error(
      "ZeptoMail configuration is incomplete. Check ZEPTO_URL and ZEPTO_TOKEN."
    );
  }

  return new SendMailClient({ url, token });
}

// ============================================================
// SEND TEMPLATE EMAIL
// ============================================================

export async function sendEmailWithTemplate({
  to,
  name,
  templateKey,
  mergeInfo,
}: SendEmailOptions) {
  const recipientEmail = to.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    throw new Error("A valid recipient email address is required.");
  }

  if (!templateKey?.trim()) {
    throw new Error("ZeptoMail template key is required.");
  }

  if (
    !mergeInfo ||
    typeof mergeInfo !== "object" ||
    Array.isArray(mergeInfo)
  ) {
    throw new Error("Valid email template merge information is required.");
  }

  const from = process.env.ZEPTO_FROM?.trim();

  if (!from) {
    throw new Error("ZEPTO_FROM is missing.");
  }

  // ZeptoMail requires every merge value to be a string.
  const formattedMergeInfo: Record<string, string> = Object.fromEntries(
    Object.entries(mergeInfo).map(([key, value]) => [
      key,
      value == null ? "" : String(value),
    ])
  );

  try {
    const client = getEmailClient();

    const response = await client.sendMailWithTemplate({
      mail_template_key: templateKey.trim(),
      from: {
        address: from,
        name: DEFAULT_SENDER_NAME,
      },
      to: [
        {
          email_address: {
            address: recipientEmail,
            name: name?.trim() || recipientEmail,
          },
        },
      ],
      merge_info: formattedMergeInfo,
    });

    return response;
  } catch (error) {
    console.error(
      "ZeptoMail delivery error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    throw new Error("Unable to send email. Please try again later.");
  }
}
