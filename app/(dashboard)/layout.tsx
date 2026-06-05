"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Sidebar from "@/components/sidebar";
import Header from "@/components/header";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="skeleton" style={{ width: 120, height: 24 }} />
    </div>
  );
  if (!user) return null;

  return (
    <div className={`layout ${collapsed ? "layout--collapsed" : ""}`}>
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen}
        onToggle={() => { setCollapsed(!collapsed); setMobileOpen(false); }} />
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 45 }}
          onClick={() => setMobileOpen(false)} />
      )}
      <Header onMenuClick={() => setMobileOpen(!mobileOpen)} />
      <main className="layout__content">{children}</main>
    </div>
  );
}
