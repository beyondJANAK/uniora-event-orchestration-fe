"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import Icon from "./icon";
import NotificationBell from "./notification-bell";
import Avatar from "./avatar";

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <header className="topbar">
      <button className="topbar__menu-btn" onClick={onMenuClick}>
        <Icon name="menu" size={22} />
      </button>
      <div className="topbar__spacer" />
      <NotificationBell />
      <div className="topbar__profile" ref={ref}>
        <button className="topbar__profile-btn" onClick={() => setOpen(!open)}>
          <Avatar profileImageId={user?.profileImageId} fallbackText={user?.fullName?.charAt(0) || "A"} className="topbar__profile-avatar" />
          <span className="topbar__profile-name">{user?.fullName}</span>
          <Icon name="chevron-down" size={16} />
        </button>
        {open && (
          <div className="topbar__dropdown">
            <div className="topbar__dropdown-header">
              <p className="topbar__dropdown-name">{user?.fullName}</p>
              <p className="topbar__dropdown-role">{user?.role}</p>
            </div>
            <div className="topbar__dropdown-divider" />
            <a href="/settings" className="topbar__dropdown-item">
              <Icon name="settings" size={16} /> Settings
            </a>
            <button className="topbar__dropdown-item topbar__dropdown-item--danger" onClick={logout}>
              <Icon name="log-out" size={16} /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
