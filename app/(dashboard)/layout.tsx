"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { navigation } from "@/lib/navigation";
import Sidebar from "@/components/sidebar";
import Header from "@/components/header";
import MasterDataSidebar from "@/components/master-data-sidebar";
import ReportSidebar from "@/components/report-sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [subCollapsed, setSubCollapsed] = useState(false);

  const showMasterDataSidebar = pathname.startsWith("/master-data");
  const showReportSidebar = pathname.startsWith("/reports");
  const showSubSidebar = showMasterDataSidebar || showReportSidebar;

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace("/login"); return; }
    if (user.userType === "CUSTOMER") { router.replace("/account"); return; }

    const matchedRoute = navigation
      .flatMap((s) => s.items)
      .find((item) => item.href !== "/dashboard" && pathname.startsWith(item.href));
    if (matchedRoute?.roles && !matchedRoute.roles.includes(user.userType)) {
      router.replace("/dashboard");
    }
  }, [user, loading, pathname, router]);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="skeleton" style={{ width: 120, height: 24 }} />
    </div>
  );
  if (!user || user.userType === "CUSTOMER") return null;

  const layoutClass = [
    "layout",
    collapsed ? "layout--collapsed" : "",
    showSubSidebar ? "layout--sub-sidebar" : "",
    showSubSidebar && subCollapsed ? "layout--sub-sidebar-collapsed" : "",
  ].filter(Boolean).join(" ");

  return (
    <div className={layoutClass}>
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen}
        onToggle={() => { setCollapsed(!collapsed); setMobileOpen(false); }} />
      {showMasterDataSidebar && (
        <Suspense>
          <MasterDataSidebar collapsed={subCollapsed} onToggle={() => setSubCollapsed(c => !c)} />
        </Suspense>
      )}
      {showReportSidebar && (
        <Suspense>
          <ReportSidebar collapsed={subCollapsed} onToggle={() => setSubCollapsed(c => !c)} />
        </Suspense>
      )}
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 45 }}
          onClick={() => setMobileOpen(false)} />
      )}
      <Header onMenuClick={() => setMobileOpen(!mobileOpen)} />
      <main className="layout__content">{children}</main>
    </div>
  );
}
