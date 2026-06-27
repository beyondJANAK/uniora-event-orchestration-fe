"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { navigation } from "@/lib/navigation";
import Icon from "./icon";
import Avatar from "./avatar";
import Logo from "./logo";

interface Props { collapsed: boolean; onToggle: () => void; mobileOpen?: boolean }

export default function Sidebar({ collapsed, onToggle, mobileOpen }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const visibleSections = navigation
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.roles || (user && item.roles.includes(user.userType))
      ),
    }))
    .filter((section) => section.items.length > 0);

  const cls = [
    "sidebar",
    collapsed ? "sidebar--collapsed" : "",
    mobileOpen ? "sidebar--mobile-open" : "",
  ].join(" ");

  return (
    <aside className={cls}>
      <div className="sidebar__brand">
        {!collapsed && (
          <Link href="/dashboard" className="sidebar__logo">
            <span className="sidebar__logo-icon"><Logo /></span>
            <span className="sidebar__logo-text">Uniora</span>
          </Link>
        )}
        <button onClick={onToggle} className="sidebar__toggle" aria-label="Toggle sidebar">
          <Icon name={collapsed ? "chevrons-right" : "chevrons-left"} size={16} />
        </button>
      </div>

      <nav className="sidebar__nav">
        {visibleSections.map((section, si) => (
          <div key={si} className={`sidebar__section${section.noDivider ? " sidebar__section--no-divider" : ""}`}>
            {!collapsed && section.label && (
              <span className="sidebar__section-label">{section.label}</span>
            )}
            <ul>
              {section.items.map((item) => {
                const hasSubSidebar = item.href === "/master-data" || item.href === "/reports";
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <li key={item.href}>
                    {hasSubSidebar ? (
                      <button
                        className={`sidebar__link ${active ? "sidebar__link--active" : ""}`}
                        title={collapsed ? item.label : undefined}
                        onClick={() => router.push(item.href)}
                      >
                        <Icon name={item.icon} size={20} />
                        {!collapsed && <span>{item.label}</span>}
                        {!collapsed && <span style={{ marginLeft: "auto", opacity: 0.4, display: "flex" }}><Icon name="chevron-right" size={14} /></span>}
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        className={`sidebar__link ${active ? "sidebar__link--active" : ""}`}
                        title={collapsed ? item.label : undefined}
                      >
                        <Icon name={item.icon} size={20} />
                        {!collapsed && <span>{item.label}</span>}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        {!collapsed && user && (
          <div className="sidebar__user">
            <Avatar profileImageId={user.profileImageId} fallbackText={user.fullName?.charAt(0) || "A"} className="sidebar__avatar" />
            <div className="sidebar__user-info">
              <span className="sidebar__user-name">{user.fullName}</span>
              <span className="sidebar__user-role">{user.role}</span>
            </div>
          </div>
        )}
        <button onClick={logout} className="sidebar__link sidebar__link--logout" title="Logout">
          <Icon name="log-out" size={20} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
