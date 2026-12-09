
import { NextRequest } from "next/server";

import { connectToDatabase } from "@/lib/db/mongodb";
import { getAuthenticatedDelegate } from "@/lib/helpers/auth";
import { apiSuccess, apiError } from "@/lib/helpers/api-response";

import Delegate from "@/models/delegate.model";

export async function GET(request: NextRequest) {
  try {
    // Verify delegate authentication.
    const authenticatedDelegate = getAuthenticatedDelegate(request);

    if (!authenticatedDelegate) {
      return apiError("Unauthorized. Please login again.", {
        status: 401,
      });
    }

    await connectToDatabase();

    // Fetch only the fields required by the frontend.
    const delegate = await Delegate.findById(
      authenticatedDelegate.delegateId,
    )
      .select("name email mobile certificates createdAt")
      .lean();

    if (!delegate) {
      return apiError("Delegate account not found.", {
        status: 404,
      });
    }

    return apiSuccess(
      {
        delegate: {
          id: String(delegate._id),
          name: delegate.name,
          email: delegate.email,
          mobile: delegate.mobile ?? null,
          certificates: delegate.certificates ?? {},
          createdAt: delegate.createdAt,
        },
      },
      {
        message: "Delegate profile fetched successfully.",
      },
    );
  } catch (error) {
    console.error("[GET_AUTH_ME_ERROR]", error);

    return apiError(
      "Unable to retrieve your profile. Please try again later.",
      { status: 500 },
    );
  }
}
