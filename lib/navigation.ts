import type { NavSection } from "./types";

export const navigation: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "grid" },
    ],
  },
  {
    label: "User Management",
    items: [
      { label: "Users",      href: "/users",      icon: "users",  roles: ["SUPER_ADMIN"] },
      { label: "Organizers", href: "/organizers", icon: "shield", roles: ["SUPER_ADMIN"] },
    ],
  },
  {
    label: "Events",
    items: [
      { label: "Events",     href: "/admin/events", icon: "calendar", roles: ["SUPER_ADMIN"] },
      { label: "My Venues",  href: "/venues",       icon: "map-pin",  roles: ["EVENT_ORGANIZER"] },
      { label: "My Events",  href: "/my-events",    icon: "calendar", roles: ["EVENT_ORGANIZER"] },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Bookings", href: "/admin/bookings", icon: "ticket", roles: ["SUPER_ADMIN"] },
      { label: "Payouts",  href: "/admin/payouts",  icon: "wallet", roles: ["SUPER_ADMIN"] },
      { label: "Staff",    href: "/admin/staff",    icon: "users",  roles: ["SUPER_ADMIN"] },
      { label: "Bookings",        href: "/bookings",        icon: "ticket",  roles: ["EVENT_ORGANIZER"] },
      { label: "Discount Codes", href: "/discount-codes",  icon: "tag",     roles: ["EVENT_ORGANIZER"] },
      { label: "Payout Account", href: "/payout-account",  icon: "wallet", roles: ["EVENT_ORGANIZER"] },
    ],
  },
  {
    label: "Master Data",
    items: [
      { label: "Master Data", href: "/master-data", icon: "list", roles: ["SUPER_ADMIN"] },
    ],
  },
  {
    label: "Analytics",
    noDivider: true,
    items: [
      { label: "Reports", href: "/reports", icon: "bar-chart", roles: ["SUPER_ADMIN", "EVENT_ORGANIZER"] },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Notifications", href: "/notifications",    icon: "bell",     roles: ["SUPER_ADMIN"] },
      { label: "Audit Logs",    href: "/admin/audit-logs", icon: "list",     roles: ["SUPER_ADMIN"] },
      { label: "Settings",      href: "/settings",          icon: "settings", roles: ["SUPER_ADMIN", "EVENT_ORGANIZER"] },
    ],
  },
];
