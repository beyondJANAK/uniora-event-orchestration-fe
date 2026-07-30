// Tabs shown on the event detail page's own tab bar (app/(dashboard)/my-events/[id]/page.tsx).
// Chat/Tasks/Analytics are deliberately NOT here - they're drawer-only tools opened straight
// from the My Events card grid (see QUICK_ACTIONS in app/(dashboard)/my-events/page.tsx), not
// full pages you navigate into.
export interface EventTabConfig {
  key: string;
  label: string;
  icon: string;
  hideWhenFree?: boolean;
}

export const EVENT_TABS: EventTabConfig[] = [
  { key: "overview", label: "Overview", icon: "layout" },
  { key: "tickets", label: "Tickets", icon: "ticket", hideWhenFree: true },
  { key: "bookings", label: "Bookings", icon: "users" },
  { key: "images", label: "Images", icon: "image" },
  { key: "schedule", label: "Schedule", icon: "clock" },
  { key: "faqs", label: "FAQs", icon: "help-circle" },
  { key: "staff", label: "Staff", icon: "user-plus" },
];
