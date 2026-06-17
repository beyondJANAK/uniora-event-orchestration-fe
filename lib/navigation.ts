import type { NavItem } from "./types";

export const navigation: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "grid" },
  { label: "Users",      href: "/users",      icon: "users",     roles: ["SUPER_ADMIN"] },
  { label: "Organizers", href: "/organizers", icon: "shield",    roles: ["SUPER_ADMIN"] },
  { label: "Events",     href: "/events",     icon: "calendar" },
  { label: "Bookings",   href: "/bookings",   icon: "ticket",    roles: ["SUPER_ADMIN", "EVENT_ORGANIZER", "CUSTOMER"] },
  { label: "Reports",       href: "/reports",       icon: "bar-chart",  roles: ["SUPER_ADMIN", "EVENT_ORGANIZER"] },
  { label: "Notifications", href: "/notifications", icon: "bell",       roles: ["SUPER_ADMIN"] },
  { label: "Settings",      href: "/settings",      icon: "settings" },
];
