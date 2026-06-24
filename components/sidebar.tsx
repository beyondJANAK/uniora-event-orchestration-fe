"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { navigation } from "@/lib/navigation";
import Icon from "./icon";
import Avatar from "./avatar";
import Logo from "./logo";

interface Props { collapsed: boolean; onToggle: () => void; mobileOpen?: boolean }

export default function Sidebar({ collapsed, onToggle, mobileOpen }: Props) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const items = navigation.filter(
    (item) => !item.roles || (user && item.roles.includes(user.userType))
  );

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
          <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={18} />
        </button>
      </div>

      <nav className="sidebar__nav">
        <ul>
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`sidebar__link ${active ? "sidebar__link--active" : ""}`}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon name={item.icon} size={20} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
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
