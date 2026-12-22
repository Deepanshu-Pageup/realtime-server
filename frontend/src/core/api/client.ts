import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type Method,
} from "axios";
import { env } from "@/core/config/env";
import type { ApiErrorPayload } from "@/shared/types/api";
import { ApiError } from "./apiError";

type UnauthorizedHandler = () => void;

let onUnauthorized: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(
  handler: UnauthorizedHandler | null,
): void {
  onUnauthorized = handler;
}

export const axiosInstance = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ApiRequestOptions
  extends Omit<AxiosRequestConfig, "url" | "data" | "method"> {
  method?: Method;
  body?: unknown;
  skipUnauthorizedHandler?: boolean;
}

export type ApiMethodOptions = Omit<ApiRequestOptions, "method" | "body">;

function normalizeAxiosError(
  error: unknown,
  skipUnauthorizedHandler: boolean,
): ApiError {
  if (error instanceof AxiosError) {
    if (!error.response) {
      return new ApiError(
        0,
        "NETWORK_ERROR",
        "Unable to reach the server. Please check your connection.",
      );
    }

    const { status, data } = error.response;
    if (status === 401 && !skipUnauthorizedHandler && onUnauthorized) {
      onUnauthorized();
    }

    const apiErr = data as Partial<ApiErrorPayload> | undefined;
    const code = apiErr?.error?.code ?? "HTTP_ERROR";
    const message =
      apiErr?.error?.message ?? `Request failed with status ${status}`;

    return new ApiError(status, code, message, apiErr?.error?.details);
  }

  if (error instanceof Error) {
    return new ApiError(0, "UNKNOWN_ERROR", error.message);
  }

  return new ApiError(0, "UNKNOWN_ERROR", "An unexpected error occurred.");
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    skipUnauthorizedHandler = false,
    ...rest
  } = options;

  try {
    const response = await axiosInstance.request<T>({
      url: path,
      method,
      data: body,
      ...rest,
    });
    return response.data;
  } catch (error) {
    throw normalizeAxiosError(error, skipUnauthorizedHandler);
  }
}

export const apiClient = {
  get<T>(path: string, options?: ApiMethodOptions): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "GET" });
  },

  post<T>(
    path: string,
    body?: unknown,
    options?: ApiMethodOptions,
  ): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "POST", body });
  },

  put<T>(
    path: string,
    body?: unknown,
    options?: ApiMethodOptions,
  ): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "PUT", body });
  },

  patch<T>(
    path: string,
    body?: unknown,
    options?: ApiMethodOptions,
  ): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "PATCH", body });
  },

  delete<T>(path: string, options?: ApiMethodOptions): Promise<T> {
    return apiFetch<T>(path, { ...options, method: "DELETE" });
  },
};
