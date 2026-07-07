"use client";

import { useSearchParams, useRouter } from "next/navigation";
import Icon from "./icon";

const SUB_ITEMS = [
  { key: "eventTypes",       label: "Event Types",       icon: "tag",     desc: "Categories of events" },
  { key: "eventCategories",  label: "Event Categories",  icon: "folder",  desc: "Group events by category" },
  { key: "venueTypes",       label: "Venue Types",       icon: "map-pin", desc: "Types of venues" },
  { key: "seatTypes",        label: "Seat Types",        icon: "layout",  desc: "Seating classifications" },
  { key: "ticketCategories", label: "Ticket Categories", icon: "ticket",  desc: "Ticket tier types" },
  { key: "currencies",       label: "Currencies",        icon: "dollar",  desc: "Supported currencies" },
];

export default function MasterDataSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const active = searchParams.get("tab") ?? "eventTypes";

  return (
    <aside className={`sub-sidebar${collapsed ? " sub-sidebar--collapsed" : ""}`}>
      <div className="sub-sidebar__header">
        {!collapsed && <><Icon name="list" size={14} /><span className="sub-sidebar__header-label">Master Data</span></>}
        <button className="sub-sidebar__toggle" onClick={onToggle} title={collapsed ? "Expand panel" : "Collapse panel"}>
          <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={14} />
        </button>
      </div>
      <nav className="sub-sidebar__nav">
        <ul>
          {SUB_ITEMS.map((item) => (
            <li key={item.key}>
              <button
                className={`sub-sidebar__link ${active === item.key ? "sub-sidebar__link--active" : ""}`}
                onClick={() => router.push(`/master-data?tab=${item.key}`)}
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
