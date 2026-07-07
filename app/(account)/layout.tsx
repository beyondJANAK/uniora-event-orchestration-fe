"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import PublicNavbar from "@/components/public-navbar";
import Icon from "@/components/icon";

const TABS = [
  { href: "/account", label: "Profile", icon: "user" },
  { href: "/account/security", label: "Security", icon: "lock" },
  { href: "/account/waitlist", label: "My Waitlist", icon: "clock" },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace("/login"); return; }
    if (user.userType !== "CUSTOMER") { router.replace("/dashboard"); return; }
  }, [user, loading, router]);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="spinner" />
    </div>
  );
  if (!user || user.userType !== "CUSTOMER") return null;

  return (
    <div className="public-page">
      <PublicNavbar />
      <main className="public-page__content">
        <div className="account-page">
          {/* Profile header */}
          <div className="account-header">
            <div className="account-header__avatar">
              {user.fullName?.charAt(0) || "U"}
            </div>
            <div className="account-header__info">
              <h1 className="account-header__name">{user.fullName}</h1>
              <p className="account-header__meta">
                @{user.username} · <span className="account-header__role">{user.role}</span>
              </p>
            </div>
            <Link href="/my-bookings" className="btn btn--outline btn--sm account-header__bookings-link">
              <Icon name="ticket" size={15} /> My Bookings
            </Link>
          </div>

          <div className="account-tabs">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href}
                className={`account-tabs__tab ${pathname === t.href ? "account-tabs__tab--active" : ""}`}>
                <Icon name={t.icon} size={15} />
                {t.label}
              </Link>
            ))}
          </div>

          <div className="account-body">{children}</div>
        </div>
      </main>
    </div>
  );
}
