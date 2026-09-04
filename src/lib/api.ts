import { useAuthStore } from "@/stores/auth";
import type { ApiResponse, RefreshResponse } from "@/lib/api-types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiRequestOptions extends Omit<RequestInit, "body" | "headers"> {
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
}

let refreshPromise: Promise<boolean> | null = null;

export async function refreshAccessToken(): Promise<boolean> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) {
    useAuthStore.getState().clear();
    return false;
  }
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) {
          useAuthStore.getState().clear();
          return false;
        }
        const envelope = (await res.json()) as ApiResponse<RefreshResponse>;
        if (!envelope.success) {
          useAuthStore.getState().clear();
          return false;
        }
        useAuthStore.setState({
          accessToken: envelope.data.accessToken,
          refreshToken: envelope.data.refreshToken,
        });
        return true;
      })
      .catch(() => {
        useAuthStore.getState().clear();
        return false;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function rawRequest(
  path: string,
  options: ApiRequestOptions,
  attempt: 0 | 1,
): Promise<Response> {
  const { body, idempotencyKey, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  const auth = useAuthStore.getState();
  if (auth.accessToken) {
    requestHeaders.set("Authorization", `Bearer ${auth.accessToken}`);
  }
  if (auth.activeCompanyId) {
    requestHeaders.set("X-Company-Id", auth.activeCompanyId);
  }
  if (idempotencyKey) {
    requestHeaders.set("Idempotency-Key", idempotencyKey);
  }
  if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (
    response.status === 401 &&
    attempt === 0 &&
    !path.startsWith("/auth/")
  ) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return rawRequest(path, options, 1);
    }
  }

  return response;
}

async function request<T>(path: string, options: ApiRequestOptions): Promise<T> {
  let response: Response;
  try {
    response = await rawRequest(path, options, 0);
  } catch (cause) {
    throw new ApiError(0, "NETWORK_ERROR", "Tidak dapat terhubung ke server", { cause });
  }

  const status = response.status;
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(status, "INVALID_RESPONSE", "Server returned non-JSON response");
  }

  if (!response.ok || !isSuccessEnvelope(payload)) {
    const error = (payload as { error?: { code?: string; message?: string; details?: unknown } })
      .error;
    throw new ApiError(
      status,
      error?.code ?? "REQUEST_FAILED",
      error?.message ?? `Request failed with status ${status}`,
      error?.details,
    );
  }

  const envelope = payload as { data: T; meta?: unknown };
  if (envelope.meta !== undefined) {
    return { data: envelope.data, meta: envelope.meta } as T;
  }
  return envelope.data;
}

function isSuccessEnvelope(payload: unknown): payload is { success: true; data: unknown } {
  return (
    typeof payload === "object" &&
    payload !== null &&
    (payload as { success?: unknown }).success === true &&
    "data" in (payload as Record<string, unknown>)
  );
}

export const api = {
  get: <T>(path: string, options?: ApiRequestOptions) =>
    request<T>(path, { method: "GET", ...options }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    request<T>(path, { method: "POST", body, ...options }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    request<T>(path, { method: "PATCH", body, ...options }),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    request<T>(path, { method: "PUT", body, ...options }),
  delete: <T>(path: string, options?: ApiRequestOptions) =>
    request<T>(path, { method: "DELETE", ...options }),
};

export function toQueryString(params: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const str = search.toString();
  return str ? `?${str}` : "";
}