import type { NavItem } from "./types";

export const navigation: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "grid" },
  { label: "Users",      href: "/users",      icon: "users",     roles: ["SUPER_ADMIN"] },
  { label: "Organizers", href: "/organizers", icon: "shield",    roles: ["SUPER_ADMIN"] },
  { label: "Master Data", href: "/master-data", icon: "list",    roles: ["SUPER_ADMIN"] },
  { label: "Events",     href: "/admin/events",     icon: "calendar",  roles: ["SUPER_ADMIN"] },
  { label: "My Venues",  href: "/venues",      icon: "map-pin",  roles: ["EVENT_ORGANIZER"] },
  { label: "My Events",  href: "/my-events",   icon: "calendar", roles: ["EVENT_ORGANIZER"] },
  { label: "Bookings",   href: "/bookings",   icon: "ticket",    roles: ["EVENT_ORGANIZER"] },
  { label: "Bookings",   href: "/admin/bookings", icon: "ticket", roles: ["SUPER_ADMIN"] },
  { label: "Payouts",    href: "/admin/payouts",  icon: "wallet", roles: ["SUPER_ADMIN"] },
  { label: "Reports",       href: "/reports",       icon: "bar-chart",  roles: ["SUPER_ADMIN", "EVENT_ORGANIZER"] },
  { label: "Notifications", href: "/notifications", icon: "bell",       roles: ["SUPER_ADMIN"] },
  { label: "Settings",      href: "/settings",      icon: "settings",   roles: ["SUPER_ADMIN", "EVENT_ORGANIZER"] },
];
