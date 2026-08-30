"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Icon from "./icon";

const ADMIN_ITEMS = [
  { key: "overview", label: "Overview",       icon: "bar-chart", desc: "Charts & platform stats" },
  { key: "events",   label: "Events Report",  icon: "calendar",  desc: "All events with revenue" },
  { key: "bookings", label: "Bookings Report", icon: "users",     desc: "All booking records" },
  { key: "revenue",  label: "Revenue Report",  icon: "bar-chart", desc: "Monthly revenue breakdown" },
  { key: "payouts",  label: "Payouts Report",  icon: "wallet",    desc: "All organizer payouts" },
];

const ORGANIZER_ITEMS = [
  { key: "overview", label: "Overview",    icon: "bar-chart", desc: "Charts & event stats" },
  { key: "events",   label: "My Events",   icon: "calendar",  desc: "Your events with revenue" },
  { key: "bookings", label: "My Bookings", icon: "users",     desc: "Bookings for your events" },
  { key: "revenue",  label: "My Revenue",  icon: "bar-chart", desc: "Your monthly revenue" },
  { key: "payouts",  label: "My Payouts",  icon: "wallet",    desc: "Your payout history" },
];

export default function ReportSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.userType === "SUPER_ADMIN";
  const items = isAdmin ? ADMIN_ITEMS : ORGANIZER_ITEMS;
  const active = searchParams.get("tab") ?? items[0].key;

  return (
    <aside className={`sub-sidebar${collapsed ? " sub-sidebar--collapsed" : ""}`}>
      <div className="sub-sidebar__header">
        {!collapsed && <><Icon name="bar-chart" size={14} /><span className="sub-sidebar__header-label">Reports</span></>}
        <button className="sub-sidebar__toggle" onClick={onToggle} title={collapsed ? "Expand panel" : "Collapse panel"}>
          <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={14} />
        </button>
      </div>
      <nav className="sub-sidebar__nav">
        <ul>
          {items.map((item) => (
            <li key={item.key}>
              <button
                className={`sub-sidebar__link ${active === item.key ? "sub-sidebar__link--active" : ""}`}
                onClick={() => router.push(`/reports?tab=${item.key}`)}
                title={collapsed ? item.label : undefined}
              >
                <span className="sub-sidebar__link-icon">
                  <Icon name={item.icon} size={15} />
                </span>
                <span className="sub-sidebar__link-label">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
