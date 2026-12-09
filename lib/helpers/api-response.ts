
import { NextResponse } from "next/server";

/**
 * Standard API response structure.
 */
export interface ApiResponse<T = null> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}

/**
 * Options for successful API responses.
 */
interface SuccessOptions {
  status?: number;
  message?: string;
}

/**
 * Options for error API responses.
 */
interface ErrorOptions {
  status?: number;
  errors?: Record<string, string[]>;
}

/**
 * Return a standardized successful API response.
 */
export function apiSuccess<T>(
  data: T,
  options: SuccessOptions = {},
): NextResponse<ApiResponse<T>> {
  const { status = 200, message = "Request successful" } = options;

  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    { status },
  );
}

/**
 * Return a standardized error API response.
 */
export function apiError(
  message: string,
  options: ErrorOptions = {},
): NextResponse<ApiResponse<null>> {
  const { status = 400, errors } = options;

  return NextResponse.json(
    {
      success: false,
      message,
      data: null,
      ...(errors && { errors }),
    },
    { status },
  );
}
