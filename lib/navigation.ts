import type { NavItem } from "./types";

export const navigation: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "grid",
  },
  {
    label: "Users",
    href: "/users",
    icon: "users",
  },
  {
    label: "Organizers",
    href: "/organizers",
    icon: "shield",
  },
  {
    label: "Events",
    href: "/events",
    icon: "calendar",
  },
  {
    label: "Bookings",
    href: "/bookings",
    icon: "ticket",
  },
  {
    label: "Reports",
    href: "/reports",
    icon: "bar-chart",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: "settings",
  },
];

export function getNavForRole(role: string | undefined): NavItem[] {
  if (!role) return [];
  // For now all admin-side roles see everything.
  // Filter here later if you add MANAGER/SUPPORT admin sub-roles.
  return navigation;
}
