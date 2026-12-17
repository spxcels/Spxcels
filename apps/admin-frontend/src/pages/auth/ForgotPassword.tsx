import { Link } from "react-router-dom";
import {
  ArrowLeft,
  LockKeyhole,
} from "lucide-react";

export default function ForgotPassword() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-app px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-line bg-surface p-7 shadow-card sm:p-9">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <LockKeyhole size={22} />
          </div>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink">
            Password recovery
          </h1>

          <p className="mt-3 text-sm leading-6 text-subtle">
            Password recovery is not available yet.
            Please contact a site administrator if you
            need help accessing your account.
          </p>

          <Link
            to="/login"
            className="mt-7 inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <ArrowLeft size={16} />
            Back to sign in
          </Link>
        </div>

        <p className="mt-6 text-center text-xs text-faint">
          SpXcel Admin · Secure access
        </p>
      </div>
    </div>
  );
}
