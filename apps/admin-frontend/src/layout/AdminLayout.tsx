import { useState } from "react";
import {
  Outlet,
  useLocation,
} from "react-router-dom";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const COLLAPSE_KEY = "spxcel.sidebar.collapsed";

export default function AdminLayout() {
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSE_KEY) === "true",
  );

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      const next = !value;
      localStorage.setItem(
        COLLAPSE_KEY,
        String(next),
      );
      return next;
    });
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-app text-ink">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapsed={toggleCollapsed}
        onCloseMobile={() =>
          setMobileOpen(false)
        }
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenMobile={() =>
            setMobileOpen(true)
          }
        />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div
              key={location.pathname}
              className="animate-fade-in"
            >
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
