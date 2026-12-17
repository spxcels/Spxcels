import { useId, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { auto } from "@/api/auto";
import { AuthResponseError } from "@/api/auth";
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
} from "@/components/ui";

function getPasswordChangeErrorMessage(
  error: unknown,
): string {
  if (error instanceof AuthResponseError) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: unknown;
          };
        };
      }
    ).response;

    const message = response?.data?.message;

    if (
      typeof message === "string" &&
      message.trim() !== ""
    ) {
      return message;
    }
  }

  return "Failed to update password.";
}

export default function SecuritySettings() {
  const formId = useId();
  const { user } = useAuth();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showOldPassword, setShowOldPassword] =
    useState(false);
  const [showNewPassword, setShowNewPassword] =
    useState(false);
  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const updatePassword = async () => {
    setError("");
    setStatus("");

    if (
      !oldPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setError("All password fields are required.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        "New password and confirm password do not match.",
      );
      return;
    }

    try {
      setLoading(true);
      await auto.changePassword(
        oldPassword,
        newPassword,
      );

      setStatus("Password updated successfully.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(
        getPasswordChangeErrorMessage(err),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Security"
        description="Change the password for your administrator account. Use a strong, unique password."
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card
          title="Change password"
          description="Use your current password to set a new one."
          actions={
            <Badge variant="purple">
              <KeyRound size={12} />
              Account security
            </Badge>
          }
        >
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-negative-100 bg-negative-50 px-4 py-3 text-sm text-negative-700"
            >
              {error}
            </div>
          )}

          {status && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            >
              <CheckCircle2 size={16} />
              {status}
            </div>
          )}

          <form
            id={formId}
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void updatePassword();
            }}
          >
            <Input
              id="current-password"
              label="Current password"
              type={
                showOldPassword ? "text" : "password"
              }
              value={oldPassword}
              onChange={(event) =>
                setOldPassword(event.target.value)
              }
              autoComplete="current-password"
              placeholder="Enter your current password"
              rightIcon={
                <button
                  type="button"
                  onClick={() =>
                    setShowOldPassword(
                      (value) => !value,
                    )
                  }
                  aria-label={
                    showOldPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                  className="text-faint transition hover:text-ink"
                >
                  {showOldPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              }
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                id="new-password"
                label="New password"
                type={
                  showNewPassword ? "text" : "password"
                }
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(
                    event.target.value,
                  )
                }
                autoComplete="new-password"
                placeholder="Choose a new password"
                rightIcon={
                  <button
                    type="button"
                    onClick={() =>
                      setShowNewPassword(
                        (value) => !value,
                      )
                    }
                    aria-label={
                      showNewPassword
                        ? "Hide new password"
                        : "Show new password"
                    }
                    className="text-faint transition hover:text-ink"
                  >
                    {showNewPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                }
              />

              <Input
                id="confirm-password"
                label="Confirm new password"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(
                    event.target.value,
                  )
                }
                autoComplete="new-password"
                placeholder="Repeat the new password"
                rightIcon={
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        (value) => !value,
                      )
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                    className="text-faint transition hover:text-ink"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                }
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-faint">
                You will stay signed in after updating
                your password.
              </p>

              <Button
                type="submit"
                form={formId}
                loading={loading}
                disabled={loading}
              >
                Update password
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card
            title="Signed in as"
            bodyClassName="p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <ShieldCheck size={18} />
              </span>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {user?.name || "Administrator"}
                </p>
                <p className="truncate text-xs text-faint">
                  {user?.email ?? "Loading…"}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-surface-muted px-3 py-3">
              <p className="text-xs leading-5 text-subtle">
                You will stay signed in after updating your
                password.
              </p>
            </div>
          </Card>

          <Card
            title="Password safety"
            bodyClassName="p-5"
          >
            <ul className="space-y-2.5 text-xs leading-5 text-subtle">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                Use a unique administrator password.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                Do not reuse credentials from another service.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" />
                Contact a site administrator if you lose access.
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
