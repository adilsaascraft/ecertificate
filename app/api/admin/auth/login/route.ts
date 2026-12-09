
import { NextRequest } from "next/server";

import { isAdminAuthenticated } from "@/lib/helpers/admin-auth";
import { apiSuccess, apiError } from "@/lib/helpers/api-response";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("adminKey" in body) ||
      typeof body.adminKey !== "string" ||
      !body.adminKey.trim()
    ) {
      return apiError("Please provide the admin key.", {
        status: 422,
      });
    }

    // Pass the submitted key through the existing authentication helper.
    const headers = new Headers();
    headers.set("x-admin-key", body.adminKey);

    const authRequest = new Request(request.url, {
      method: "GET",
      headers,
    });

    if (!isAdminAuthenticated(authRequest)) {
      return apiError("Invalid admin key.", {
        status: 401,
      });
    }

    return apiSuccess(
      {
        authenticated: true,
      },
      {
        message: "Admin login successful.",
      },
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return apiError("Invalid JSON request body.", {
        status: 400,
      });
    }

    console.error("[ADMIN_LOGIN_ERROR]", error);

    return apiError(
      "Unable to process admin login. Please try again later.",
      { status: 500 },
    );
  }
}
