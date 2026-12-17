import api from "./axios";
import {
  parseAdminUser,
  type AdminUser,
} from "./auth-response";

export {
  AuthResponseError,
  isValidAdminEmail,
  type AdminUser,
} from "./auth-response";

// Logout clears the HttpOnly cookie. Keep one request active at a time
// so a login cannot race a late logout response.
let activeLogout: Promise<boolean> | null = null;

export function isLogoutPending(): boolean {
  return activeLogout !== null;
}

export async function login(
  email: string,
  password: string,
): Promise<AdminUser> {
  // Wait for any pending logout to settle before issuing the login
  // request, otherwise a late logout could clear the new cookie.
  while (activeLogout) {
    await activeLogout;
  }

  const res = await api.post<unknown>("/auth/login", {
    email,
    password,
  });

  return parseAdminUser(res.data);
}

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  currentPassword?: string;
}

export async function updateProfile(
  input: UpdateProfileInput,
): Promise<AdminUser> {
  const res = await api.patch<unknown>(
    "/admin/profile",
    input,
  );

  return parseAdminUser(res.data);
}

export async function uploadAdminAvatar(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<AdminUser> {
  const formData = new FormData();

  formData.append("avatar", file);

  const res = await api.post<unknown>(
    "/admin/profile/avatar",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },

      onUploadProgress: (event) => {
        if (!onProgress || !event.total) {
          return;
        }

        onProgress(
          Math.round(
            (event.loaded / event.total) * 100,
          ),
        );
      },
    },
  );

  return parseAdminUser(res.data);
}

export async function deleteAdminAvatar(): Promise<AdminUser> {
  const res = await api.delete<unknown>(
    "/admin/profile/avatar",
  );

  return parseAdminUser(res.data);
}

export async function getMe(): Promise<AdminUser | null> {
  try {
    const res = await api.get<unknown>("/auth/me");
    return parseAdminUser(res.data);
  } catch {
    return null;
  }
}

export function logout(): Promise<boolean> {
  if (activeLogout) {
    return activeLogout;
  }

  // Always settle to a boolean and clear the pending marker,
  // including failures and timeouts.
  const request = api
    .post("/auth/logout")
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      activeLogout = null;
    });

  activeLogout = request;

  return request;
}

export async function changePassword(
  oldPassword: string,
  newPassword: string,
): Promise<{ ok: true }> {
  await api.patch("/auth/change-password", {
    oldPassword,
    newPassword,
  });
  return { ok: true };
}
