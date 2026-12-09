
"use client";

// ============================================================
// TYPES
// ============================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}

export interface ApiRequestOptions
  extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeout?: number;
  requiresAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

// ============================================================
// CONFIGURATION
// ============================================================

const DEFAULT_TIMEOUT = 15_000;

const TOKEN_KEY = "delegate_access_token";

// ============================================================
// AUTH TOKEN
// ============================================================

export function getAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// ============================================================
// REQUEST HELPER
// ============================================================

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    body,
    timeout = DEFAULT_TIMEOUT,
    requiresAuth = true,
    headers: customHeaders,
    signal,
    ...requestOptions
  } = options;

  const headers = new Headers(customHeaders);

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  if (!isFormData && body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  // ----------------------------------------------------------
  // AUTHENTICATION
  // ----------------------------------------------------------

  if (requiresAuth) {
    const token = getAccessToken();

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  // ----------------------------------------------------------
  // REQUEST BODY
  // ----------------------------------------------------------

  let requestBody: BodyInit | undefined;

  if (body !== undefined) {
    if (isFormData) {
      requestBody = body;
    } else if (
      typeof body === "string" ||
      body instanceof Blob ||
      body instanceof ArrayBuffer
    ) {
      requestBody = body as BodyInit;
    } else {
      requestBody = JSON.stringify(body);
    }
  }

  // ----------------------------------------------------------
  // TIMEOUT
  // ----------------------------------------------------------

  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  const abortRequest = () => controller.abort();

  signal?.addEventListener("abort", abortRequest, {
    once: true,
  });

  // ----------------------------------------------------------
  // FETCH REQUEST
  // ----------------------------------------------------------

  try {
    const response = await fetch(endpoint, {
      ...requestOptions,
      headers,
      body: requestBody,
      signal: controller.signal,
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type");

    let result: ApiResponse<T>;

    if (contentType?.includes("application/json")) {
      result = await response.json();
    } else {
      const message = await response.text();

      throw new ApiError(
        message || "Unexpected server response.",
        response.status,
      );
    }

    if (!response.ok || !result.success) {
      throw new ApiError(
        result.message || "Something went wrong.",
        response.status,
        result.errors,
      );
    }

    return result.data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new ApiError(
        "Request timed out. Please try again.",
        408,
      );
    }

    throw new ApiError(
      error instanceof Error
        ? error.message
        : "Network error. Please check your connection.",
      0,
    );
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortRequest);
  }
}

// ============================================================
// HTTP METHODS
// ============================================================

export const api = {
  get<T>(
    endpoint: string,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiRequest<T>(endpoint, {
      ...options,
      method: "GET",
    });
  },

  post<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiRequest<T>(endpoint, {
      ...options,
      method: "POST",
      body,
    });
  },

  put<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiRequest<T>(endpoint, {
      ...options,
      method: "PUT",
      body,
    });
  },

  patch<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiRequest<T>(endpoint, {
      ...options,
      method: "PATCH",
      body,
    });
  },

  delete<T>(
    endpoint: string,
    options?: Omit<ApiRequestOptions, "method" | "body">,
  ) {
    return apiRequest<T>(endpoint, {
      ...options,
      method: "DELETE",
    });
  },
};

// ============================================================
// PDF DOWNLOAD
// ============================================================

export async function downloadFile(
  endpoint: string,
  fileName: string,
): Promise<void> {
  const token = getAccessToken();

  if (!token) {
    throw new ApiError("Please log in to download certificates.", 401);
  }

  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 60_000);

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = "Unable to download certificate.";

      try {
        const result = await response.json();
        message = result.message || message;
      } catch {
        // Keep the default error message.
      }

      throw new ApiError(message, response.status);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = objectUrl;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(objectUrl);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new ApiError(
        "Certificate download timed out. Please try again.",
        408,
      );
    }

    throw new ApiError(
      "Unable to download certificate. Please try again.",
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
