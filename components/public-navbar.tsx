"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Icon from "./icon";
import Avatar from "./avatar";
import Logo from "./logo";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/about", label: "About" },
];

export default function PublicNavbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const accountHref = user?.userType === "CUSTOMER" ? "/account" : "/dashboard";
  const accountLabel = user?.userType === "CUSTOMER" ? "My Account" : "Dashboard";

  return (
    <>
      <header className="public-navbar">
        <Link href="/" className="public-navbar__logo">
          <span className="public-navbar__logo-icon"><Logo /></span>
          Uniora
        </Link>

        <nav className="public-navbar__links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={`public-navbar__link ${pathname === l.href ? "public-navbar__link--active" : ""}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="public-navbar__actions">
          {user ? (
            <div style={{ position: "relative" }} ref={ref}>
              <button className="topbar__profile-btn" onClick={() => setDropdownOpen((o) => !o)}>
                <Avatar profileImageId={user.profileImageId} fallbackText={user.fullName?.charAt(0) || "U"} className="topbar__profile-avatar" />
                <span className="topbar__profile-name">{user.fullName}</span>
                <Icon name="chevron-down" size={16} />
              </button>
              {dropdownOpen && (
                <div className="topbar__dropdown">
                  <div className="topbar__dropdown-header">
                    <p className="topbar__dropdown-name">{user.fullName}</p>
                    <p className="topbar__dropdown-role">{user.role}</p>
                  </div>
                  <div className="topbar__dropdown-divider" />
                  <Link href={accountHref} className="topbar__dropdown-item">
                    <Icon name="user" size={16} /> {accountLabel}
                  </Link>
                  <button className="topbar__dropdown-item topbar__dropdown-item--danger" onClick={logout}>
                    <Icon name="log-out" size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn btn--outline btn--sm">Log in</Link>
              <Link href="/register" className="btn btn--accent btn--sm">Sign up</Link>
            </>
          )}
          <button className="public-navbar__menu-btn" onClick={() => setMobileOpen((o) => !o)}>
            <Icon name={mobileOpen ? "x" : "menu"} size={22} />
          </button>
        </div>
      </header>

      <div className={`public-navbar__mobile ${mobileOpen ? "public-navbar__mobile--open" : ""}`}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="public-navbar__link" onClick={() => setMobileOpen(false)}>
            {l.label}
          </Link>
        ))}
      </div>
    </>
  );
}
