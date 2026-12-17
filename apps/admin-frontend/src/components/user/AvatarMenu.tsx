import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { toast } from "sonner";
import {
  ChevronDown,
  LogOut,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { userMenuConfig } from "./menu.config";

function initials(
  name: string | undefined,
  email: string | undefined,
) {
  const source = name?.trim() || email || "A";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function AvatarVisual({
  src,
  name,
  email,
  className,
}: {
  src: string | null | undefined;
  name: string | undefined;
  email: string | undefined;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        onError={() => setFailed(true)}
        className={clsx(
          "shrink-0 rounded-full object-cover",
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={clsx(
        "flex shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700",
        className,
      )}
    >
      {initials(name, email)}
    </span>
  );
}

export default function AvatarMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (
      event: MouseEvent,
    ) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node,
        )
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (
      event: KeyboardEvent,
    ) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handlePointerDown,
    );

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handlePointerDown,
      );

      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [open]);

  const handleLogout = () => {
    setOpen(false);

    // logout() clears local auth synchronously before awaiting
    // the server request.
    const serverLogout = logout();
    navigate("/login", { replace: true });

    void serverLogout.then((succeeded) => {
      if (!succeeded) {
        toast.warning(
          "Signed out locally, but the server could not complete the logout.",
        );
      }
    });
  };

  const goTo = (href: string) => {
    navigate(href);
    setOpen(false);
  };

  return (
    <div
      className="relative"
      ref={menuRef}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        className="flex items-center gap-2 rounded-full border border-line bg-surface p-1 pr-2 shadow-sm transition hover:border-line-strong hover:bg-surface-muted"
      >
        <AvatarVisual
          key={user?.avatar ?? "initials"}
          src={user?.avatar}
          name={user?.name}
          email={user?.email}
          className="h-8 w-8 text-xs"
        />

        <ChevronDown
          size={14}
          className="text-faint"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-scale-in absolute right-0 z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-line bg-surface shadow-popover"
        >
          <div className="border-b border-line bg-surface-muted/60 p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => goTo(userMenuConfig.profileHref)}
              className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-surface-strong"
            >
              <AvatarVisual
                key={user?.avatar ?? "initials"}
                src={user?.avatar}
                name={user?.name}
                email={user?.email}
                className="h-10 w-10 text-sm"
              />

              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">
                  {user?.name || "Administrator"}
                </span>

                <span className="block truncate text-xs text-subtle">
                  {user?.email ?? "Signed in"}
                </span>
              </span>
            </button>
          </div>

          <div className="border-t border-line p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-negative-600 transition hover:bg-negative-50"
            >
              <LogOut size={16} />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
