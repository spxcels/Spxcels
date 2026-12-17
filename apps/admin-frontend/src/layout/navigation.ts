import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Database,
  Images,
  LayoutDashboard,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

export type AdminNavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

export const adminNavGroups: AdminNavGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Dashboard",
        to: "/admin/dashboard",
        icon: LayoutDashboard,
        isActive: (pathname) =>
          pathname === "/admin/dashboard",
      },
    ],
  },
  {
    label: "Catalog",
    items: [
      {
        label: "Brands",
        to: "/admin/products/phones",
        icon: Building2,
        isActive: (pathname) =>
          pathname === "/admin/products/phones",
      },
      {
        label: "Phone Models",
        to: "/admin/products/phones/models",
        icon: Smartphone,
        isActive: (pathname) =>
          pathname.startsWith(
            "/admin/products/phones/models",
          ) ||
          pathname.startsWith(
            "/admin/products/phones/editor/",
          ) ||
          pathname.startsWith(
            "/admin/products/phones/basic-info/",
          ) ||
          pathname.startsWith(
            "/admin/products/phones/create",
          ) ||
          pathname.includes("/spec-organizer/"),
      },
      {
        label: "Phone Card Images",
        to: "/admin/products/phones/images",
        icon: Images,
        isActive: (pathname) =>
          pathname.startsWith(
            "/admin/products/phones/images",
          ) ||
          pathname.includes("/card-image/"),
      },
    ],
  },
];

export type AdminSettingsNavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
};

export type AdminSettingsSection =
  AdminSettingsNavItem & {
    description: string;
    actionLabel: string;
  };

export const adminSettingsSections: AdminSettingsSection[] =
  [
    {
      label: "Security",
      to: "/admin/settings/security",
      icon: ShieldCheck,
      description:
        "Manage administrator password and account security.",
      actionLabel: "Manage Security",
    },
    {
      label: "Database",
      to: "/admin/settings/database",
      icon: Database,
      description:
        "Review PostgreSQL connectivity and database status.",
      actionLabel: "View Database Status",
    },
  ];

export const adminSettingsNavItems: AdminSettingsNavItem[] =
  [
    {
      label: "Overview",
      to: "/admin/settings",
      icon: LayoutDashboard,
      end: true,
    },
    ...adminSettingsSections,
  ];

export type PageMeta = {
  group: string;
  title: string;
};

export function getPageMeta(
  pathname: string,
): PageMeta {
  if (pathname === "/admin/dashboard") {
    return {
      group: "Workspace",
      title: "Dashboard",
    };
  }

  if (pathname === "/admin/products/phones") {
    return {
      group: "Catalog",
      title: "Brands",
    };
  }

  if (
    pathname.startsWith(
      "/admin/products/phones/models",
    ) ||
    pathname.startsWith(
      "/admin/products/phones/create",
    )
  ) {
    return {
      group: "Catalog",
      title: "Phone Models",
    };
  }

  if (
    pathname.startsWith(
      "/admin/products/phones/images",
    )
  ) {
    return {
      group: "Catalog",
      title: "Phone Card Images",
    };
  }

  if (
    pathname.startsWith(
      "/admin/products/phones/editor/",
    )
  ) {
    return {
      group: "Phone Models",
      title: "Model workspace",
    };
  }

  if (
    pathname.startsWith(
      "/admin/products/phones/basic-info/",
    )
  ) {
    return {
      group: "Phone Models",
      title: "Basic information",
    };
  }

  if (pathname.includes("/spec-organizer/")) {
    return {
      group: "Phone Models",
      title: "Specifications",
    };
  }

  if (pathname.includes("/card-image/")) {
    return {
      group: "Phone Card Images",
      title: "Card image",
    };
  }

  if (pathname === "/admin/user-profile") {
    return {
      group: "Account",
      title: "User Profile",
    };
  }

  if (pathname === "/admin/settings") {
    return {
      group: "Account",
      title: "Settings",
    };
  }

  const settingsItem = adminSettingsNavItems.find(
    (item) => pathname === item.to,
  );

  if (settingsItem) {
    return {
      group: "Account",
      title: settingsItem.label,
    };
  }

  if (pathname.startsWith("/admin/settings")) {
    return {
      group: "Account",
      title: "Settings",
    };
  }

  return {
    group: "Admin",
    title: "Workspace",
  };
}
