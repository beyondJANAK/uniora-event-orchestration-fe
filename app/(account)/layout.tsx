"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import PublicNavbar from "@/components/public-navbar";
import Icon from "@/components/icon";

const TABS = [
  { href: "/account", label: "Profile" },
  { href: "/account/bookings", label: "My Bookings" },
  { href: "/account/security", label: "Security" },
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
      <div className="skeleton" style={{ width: 120, height: 24 }} />
    </div>
  );
  if (!user || user.userType !== "CUSTOMER") return null;

  return (
    <div className="public-page">
      <PublicNavbar />
      <main className="public-page__content">
        <div className="page" style={{ maxWidth: 720, margin: "0 auto" }}>
          <div className="page__header">
            <h1 className="page__title">
              <span style={{ display: "inline-flex", verticalAlign: "-3px", marginRight: 8 }}><Icon name="user" size={20} /></span>
              My Account
            </h1>
            <p className="page__subtitle">Manage your profile and account security</p>
          </div>
          <div className="tabs">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href} className={`tabs__tab ${pathname === t.href ? "tabs__tab--active" : ""}`}>
                {t.label}
              </Link>
            ))}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
