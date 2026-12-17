import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  getAuthGeneration,
  hasValidSession,
  notifyUnauthorized,
} from "./auth-session";
import {
  API_BASE_URL,
  REQUEST_TIMEOUT_MS,
} from "./config";

export { AUTH_UNAUTHORIZED_EVENT } from "./auth-session";

interface AuthGenerationConfig
  extends InternalAxiosRequestConfig {
  authGeneration?: number;
}

function requestPath(url: string | undefined): string {
  return typeof url === "string"
    ? url.replace(/[?#].*$/, "")
    : "";
}

function isLoginRequest(url: string | undefined): boolean {
  return requestPath(url).endsWith("/auth/login");
}

function isSessionRequest(url: string | undefined): boolean {
  return requestPath(url).endsWith("/auth/me");
}

function isChangePasswordRequest(
  url: string | undefined,
): boolean {
  return requestPath(url).endsWith(
    "/auth/change-password",
  );
}

function getRequestGeneration(
  config: unknown,
): number | undefined {
  if (typeof config !== "object" || config === null) {
    return undefined;
  }

  const generation = (
    config as { authGeneration?: unknown }
  ).authGeneration;

  return typeof generation === "number"
    ? generation
    : undefined;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  (config as AuthGenerationConfig).authGeneration =
    getAuthGeneration();

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401
    ) {
      handleUnauthorized(error);
    }

    return Promise.reject(error);
  },
);

function handleUnauthorized(error: AxiosError): void {
  const url = error.config?.url;

  if (isLoginRequest(url) || isSessionRequest(url)) {
    return;
  }

  const requestGeneration = getRequestGeneration(
    error.config,
  );

  if (
    requestGeneration !== undefined &&
    requestGeneration !== getAuthGeneration()
  ) {
    return;
  }

  // A wrong old password also returns 401, so probe the session
  // through a client without this interceptor before logging out.
  if (isChangePasswordRequest(url)) {
    const generation =
      requestGeneration ?? getAuthGeneration();

    void hasValidSession(generation).then((valid) => {
      if (!valid) {
        notifyUnauthorized(generation);
      }
    });

    return;
  }

  notifyUnauthorized();
}

export default api;
