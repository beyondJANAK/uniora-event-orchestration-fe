"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Icon from "./icon";
import Avatar from "./avatar";
import Logo from "./logo";

const LINKS = [
  { href: "/", label: "Home", exact: true },
  { href: "/events", label: "Events", exact: true },
  { href: "/events/featured", label: "Featured", exact: false },
  { href: "/events/upcoming", label: "Upcoming", exact: false },
  { href: "/about", label: "About", exact: false },
];

export default function PublicNavbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const isCustomer = user?.userType === "CUSTOMER";
  const accountHref = isCustomer ? "/account" : "/dashboard";
  const accountLabel = isCustomer ? "My Profile" : "Dashboard";

  return (
    <>
      <header className={`public-navbar${scrolled ? " public-navbar--scrolled" : ""}`}>
        <Link href="/" className="public-navbar__logo">
          <span className="public-navbar__logo-icon">
            <Logo variant="black" />
          </span>
          <span className="public-navbar__logo-text">Uniora</span>
        </Link>

        <nav className="public-navbar__links">
          {LINKS.map((l) => {
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href}
                className={`public-navbar__link${active ? " public-navbar__link--active" : ""}`}>
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="public-navbar__actions">
          {user ? (
            <div style={{ position: "relative" }} ref={ref}>
              <button className="public-navbar__user-btn" onClick={() => setDropdownOpen((o) => !o)}>
                <Avatar
                  profileImageId={user.profileImageId}
                  fallbackText={user.fullName?.charAt(0) || "U"}
                  className="public-navbar__avatar"
                />
                <span className="public-navbar__user-name">{user.fullName?.split(" ")[0]}</span>
                <Icon name="chevron-down" size={15} />
              </button>
              {dropdownOpen && (
                <div className="topbar__dropdown" style={{ minWidth: 200 }}>
                  <div className="topbar__dropdown-header">
                    <p className="topbar__dropdown-name">{user.fullName}</p>
                    <p className="topbar__dropdown-role">{user.role}</p>
                  </div>
                  <div className="topbar__dropdown-divider" />
                  <Link href={accountHref} className="topbar__dropdown-item" onClick={() => setDropdownOpen(false)}>
                    <Icon name="user" size={16} /> {accountLabel}
                  </Link>
                  {isCustomer && (
                    <Link href="/my-bookings" className="topbar__dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <Icon name="ticket" size={16} /> My Bookings
                    </Link>
                  )}
                  <button className="topbar__dropdown-item topbar__dropdown-item--danger" onClick={logout}>
                    <Icon name="log-out" size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn btn--outline public-navbar__btn-login">Log in</Link>
              <Link href="/register" className="btn btn--accent public-navbar__btn-signup">Sign up</Link>
            </>
          )}
          <button className="public-navbar__menu-btn" onClick={() => setMobileOpen((o) => !o)}
            aria-label="Menu">
            <Icon name={mobileOpen ? "x" : "menu"} size={22} />
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      <div className={`public-navbar__mobile${mobileOpen ? " public-navbar__mobile--open" : ""}`}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="public-navbar__mobile-link"
            onClick={() => setMobileOpen(false)}>
            {l.label}
          </Link>
        ))}
        <div className="public-navbar__mobile-divider" />
        {user ? (
          <>
            <Link href={accountHref} className="public-navbar__mobile-link" onClick={() => setMobileOpen(false)}>
              {accountLabel}
            </Link>
            {isCustomer && (
              <Link href="/my-bookings" className="public-navbar__mobile-link" onClick={() => setMobileOpen(false)}>
                My Bookings
              </Link>
            )}
            <button className="public-navbar__mobile-link public-navbar__mobile-link--danger" onClick={() => { logout(); setMobileOpen(false); }}>
              Logout
            </button>
          </>
        ) : (
          <div style={{ display: "flex", gap: 10, padding: "4px 0" }}>
            <Link href="/login" className="btn btn--outline public-navbar__btn-login" onClick={() => setMobileOpen(false)}>Log in</Link>
            <Link href="/register" className="btn btn--accent public-navbar__btn-signup" onClick={() => setMobileOpen(false)}>Sign up</Link>
          </div>
        )}
      </div>
    </>
  );
}
