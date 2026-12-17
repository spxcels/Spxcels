import {
  useState,
  type FormEvent,
} from "react";

import {
  Eye,
  EyeOff,
  Layers3,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import { Button, Input } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { AuthResponseError } from "@/api/auth";

function getLoginErrorMessage(error: unknown): string {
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

  return "Unable to sign in. Please try again.";
}

export default function Login() {
  const navigate = useNavigate();

  const {
    user,
    loading: authLoading,
    logoutPending,
    login,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!authLoading && user) {
    return (
      <Navigate
        to="/admin/dashboard"
        replace
      />
    );
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setError("");

    if (logoutPending) {
      return;
    }

    const normalizedEmail = email.trim();

    if (!normalizedEmail || !password) {
      setError(
        "Email and password are required.",
      );
      return;
    }

    try {
      setLoading(true);
      await login(
        normalizedEmail,
        password,
      );
      navigate("/admin/dashboard");
    } catch (err: unknown) {
      setError(getLoginErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-app lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#17153a] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="bg-grid absolute inset-0 opacity-50" />
        <div className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-[#17153a]">
              S
            </span>

            <div>
              <p className="text-base font-semibold tracking-tight">
                SpXcel
              </p>
              <p className="text-xs text-indigo-200/70">
                Admin console
              </p>
            </div>
          </div>

          <div className="mt-20 max-w-lg">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-100">
              <Sparkles size={13} />
              Device data operations
            </span>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.15] tracking-[-0.03em] xl:text-[44px]">
              The control room for your device catalog.
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-7 text-indigo-100/70">
              Manage brands, phone models, structured
              specifications and media from one focused
              workspace.
            </p>

            <div className="mt-10 space-y-4">
              {[
                {
                  icon: Layers3,
                  title: "Catalog management",
                  description:
                    "Keep brands and models organized and current.",
                },
                {
                  icon: Sparkles,
                  title: "Structured specifications",
                  description:
                    "Turn raw spec sheets into reviewable data.",
                },
                {
                  icon: ShieldCheck,
                  title: "Protected administration",
                  description:
                    "Secure, session-based access for your team.",
                },
              ].map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-indigo-200">
                      <Icon size={15} />
                    </span>

                    <div>
                      <p className="text-sm font-medium text-white">
                        {feature.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-indigo-100/60">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <p className="relative text-xs text-indigo-200/50">
          Private administration workspace ·{" "}
          {new Date().getFullYear()}
        </p>
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm">
              S
            </span>

            <div>
              <p className="text-base font-semibold tracking-tight text-ink">
                SpXcel
              </p>
              <p className="text-xs text-subtle">
                Admin console
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
                Welcome back
              </p>

              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                Sign in to your workspace
              </h1>

              <p className="mt-2 text-sm leading-6 text-subtle">
                Use your administrator account to
                continue managing the catalog.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5"
            >
              <Input
                id="login-email"
                label="Email address"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
              />

              <Input
                id="login-password"
                label="Password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value,
                  )
                }
                rightIcon={
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (value) => !value,
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    className="pointer-events-auto text-faint transition hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                }
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-negative-100 bg-negative-50 px-3.5 py-3 text-sm text-negative-700"
                >
                  {error}
                </div>
              )}

              {logoutPending && (
                <p
                  className="text-sm text-subtle"
                  role="status"
                >
                  Waiting for the previous sign-out to
                  finish…
                </p>
              )}

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loading}
                disabled={
                  loading || logoutPending
                }
              >
                {logoutPending
                  ? "Signing out..."
                  : loading
                    ? "Signing in..."
                    : "Sign in"}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-3 text-sm">
              <span className="text-subtle">
                Need help signing in?
              </span>

              <Link
                to="/forgot-password"
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                Password help
              </Link>
            </div>
          </div>

          <p className="mt-6 text-center text-xs leading-5 text-faint">
            © {new Date().getFullYear()} SpXcel ·
            Secure administrator access
          </p>
        </div>
      </main>
    </div>
  );
}
