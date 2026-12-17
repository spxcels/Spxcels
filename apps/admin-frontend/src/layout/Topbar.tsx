import { useLocation } from "react-router-dom";
import { ChevronRight, Menu } from "lucide-react";

import { AvatarMenu } from "@/components/user";
import { getPageMeta } from "./navigation";

type TopbarProps = {
  onOpenMobile: () => void;
};

export default function Topbar({
  onOpenMobile,
}: TopbarProps) {
  const location = useLocation();
  const meta = getPageMeta(location.pathname);

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-surface/90 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-subtle transition hover:bg-surface-strong hover:text-ink lg:hidden"
          >
            <Menu size={19} />
          </button>

          <div className="min-w-0">
            <div className="hidden items-center gap-1.5 text-[11px] font-medium text-subtle sm:flex">
              <span>Admin</span>
              <ChevronRight size={11} />
              <span>{meta.title}</span>
            </div>

            <p className="truncate text-[15px] font-semibold tracking-tight text-ink">
              {meta.title}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <AvatarMenu />
        </div>
      </div>
    </header>
  );
}
