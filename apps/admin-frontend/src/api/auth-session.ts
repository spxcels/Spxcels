import axios from "axios";

import { parseAdminUser } from "./auth-response";
import {
  API_BASE_URL,
  REQUEST_TIMEOUT_MS,
} from "./config";

export const AUTH_UNAUTHORIZED_EVENT =
  "spxcel:auth-unauthorized";

// Bumped whenever the authenticated identity changes or becomes invalid.
// Async results compare their captured generation before applying state.
let authGeneration = 0;
let lastUnauthorizedGeneration = -1;

export function getAuthGeneration(): number {
  return authGeneration;
}

export function invalidateAuthGeneration(): void {
  authGeneration += 1;
}

export function notifyUnauthorized(
  expectedGeneration?: number,
): void {
  if (
    expectedGeneration !== undefined &&
    expectedGeneration !== authGeneration
  ) {
    return;
  }

  // Ignore duplicate notifications for the same invalidated session.
  if (lastUnauthorizedGeneration === authGeneration) {
    return;
  }

  authGeneration += 1;
  lastUnauthorizedGeneration = authGeneration;

  window.dispatchEvent(
    new Event(AUTH_UNAUTHORIZED_EVENT),
  );
}

const sessionProbeClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

interface SessionProbe {
  generation: number;
  promise: Promise<boolean>;
}

let sessionProbe: SessionProbe | null = null;

async function probeSession(): Promise<boolean> {
  try {
    const res = await sessionProbeClient.get<unknown>(
      "/auth/me",
    );

    parseAdminUser(res.data);

    return true;
  } catch {
    return false;
  }
}

export function hasValidSession(
  generation: number,
): Promise<boolean> {
  if (sessionProbe?.generation === generation) {
    return sessionProbe.promise;
  }

  const promise = probeSession();
  sessionProbe = { generation, promise };

  void promise.finally(() => {
    if (sessionProbe?.promise === promise) {
      sessionProbe = null;
    }
  });

  return promise;
}
