import { Link, useLocation } from "react-router-dom";
import clsx from "clsx";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from "lucide-react";

import { adminNavGroups } from "./navigation";

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
};

function matchesNavPath(
  pathname: string,
  to: string,
) {
  return (
    pathname === to ||
    pathname.startsWith(`${to}/`)
  );
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onCloseMobile,
}: SidebarProps) {
  const location = useLocation();

  const settingsSectionActive = matchesNavPath(
    location.pathname,
    "/admin/settings",
  );

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="animate-overlay-in fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-[280px] max-w-[85vw] flex-col border-r border-line bg-surface transition-[transform,width] duration-200 ease-out lg:static lg:z-auto lg:shrink-0 lg:translate-x-0",
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full",
          collapsed ? "lg:w-[84px]" : "lg:w-[268px]",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-line px-4">
          <Link
            to="/admin/dashboard"
            onClick={onCloseMobile}
            className="flex min-w-0 items-center gap-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm shadow-brand-600/25">
              S
            </span>

            <span
              className={clsx(
                "min-w-0",
                collapsed && "lg:hidden",
              )}
            >
              <span className="block truncate text-[15px] font-semibold tracking-tight text-ink">
                SpXcel
              </span>
              <span className="block truncate text-[11px] font-medium uppercase tracking-[0.12em] text-faint">
                Admin console
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-faint transition hover:bg-surface-strong hover:text-ink lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {adminNavGroups.map((group) => (
            <div
              key={group.label}
              className="mb-1"
            >
              <p
                className={clsx(
                  "px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint",
                  collapsed && "lg:hidden",
                )}
              >
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.isActive(
                    location.pathname,
                  );

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={onCloseMobile}
                      title={
                        collapsed
                          ? item.label
                          : undefined
                      }
                      aria-current={
                        active ? "page" : undefined
                      }
                      className={clsx(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150",
                        active
                          ? "bg-brand-50 font-semibold text-brand-700"
                          : "font-medium text-subtle hover:bg-surface-strong hover:text-ink",
                        collapsed &&
                          "lg:justify-center lg:px-0",
                      )}
                    >
                      <Icon
                        size={18}
                        strokeWidth={
                          active ? 2.1 : 1.8
                        }
                        className={clsx(
                          "shrink-0",
                          active
                            ? "text-brand-600"
                            : "text-faint",
                        )}
                      />

                      <span
                        className={clsx(
                          "truncate",
                          collapsed && "lg:hidden",
                        )}
                      >
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <Link
            to="/admin/settings"
            onClick={onCloseMobile}
            title={collapsed ? "Settings" : undefined}
            aria-current={
              location.pathname === "/admin/settings"
                ? "page"
                : undefined
            }
            className={clsx(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              settingsSectionActive
                ? "bg-brand-50 font-semibold text-brand-700"
                : "font-medium text-subtle hover:bg-surface-strong hover:text-ink",
              collapsed &&
                "lg:justify-center lg:px-0",
            )}
          >
            <Settings
              size={18}
              strokeWidth={
                settingsSectionActive ? 2.1 : 1.8
              }
              className={clsx(
                "shrink-0",
                settingsSectionActive
                  ? "text-brand-600"
                  : "text-faint",
              )}
            />

            <span
              className={clsx(
                "truncate",
                collapsed && "lg:hidden",
              )}
            >
              Settings
            </span>
          </Link>

          <button
            type="button"
            onClick={onToggleCollapsed}
            className={clsx(
              "mt-2 hidden w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-subtle transition hover:bg-surface-strong hover:text-ink lg:flex",
              collapsed && "justify-center px-0",
            )}
            aria-label={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <>
                <PanelLeftClose size={17} />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
