"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { staffLoginApi, getStaffIdentity, clearStaffSession } from "@/lib/api";
import type { StaffAssignmentRes } from "@/lib/types";
import Icon from "@/components/icon";

export default function StaffDashboardPage() {
  const router = useRouter();
  const [identity, setIdentity] = useState<{ staffIdentityId: number; fullName: string; email: string } | null>(null);
  const [assignments, setAssignments] = useState<StaffAssignmentRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = getStaffIdentity();
    if (!id) { router.replace("/login"); return; }
    setIdentity(id);
    staffLoginApi.getMyAssignments()
      .then((res) => setAssignments(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load assignments"))
      .finally(() => setLoading(false));
  }, [router]);

  function handleLogout() {
    clearStaffSession();
    router.replace("/login");
  }

  const current = assignments.filter((a) => a.currentlyValid);
  const history = assignments.filter((a) => !a.currentlyValid);

  return (
    <div className="page" style={{ maxWidth: 720, margin: "0 auto" }}>
      <div className="page__header-row">
        <div>
          <h1>Staff Dashboard</h1>
          {identity && <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>{identity.fullName} · {identity.email}</p>}
        </div>
        <button className="btn btn--outline" onClick={handleLogout}>
          <Icon name="log-out" size={16} /> Sign out
        </button>
      </div>

      {error && (
        <div className="login-card__error" style={{ marginBottom: 16 }}>
          <Icon name="alert-circle" size={16} />
          {error}
        </div>
      )}

      <div className="card">
        <div className="card__header"><h3>Active assignments</h3></div>
        <div className="card__body">
          {loading ? (
            <p style={{ color: "var(--text-tertiary)" }}>Loading…</p>
          ) : current.length === 0 ? (
            <div className="empty-state">
              <Icon name="calendar" size={32} />
              <p>No active staff access right now.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {current.map((a) => (
                <div key={a.eventStaffId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.eventTitle}</div>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{a.eventRole.replace(/_/g, " ")} · valid {a.validFrom} – {a.validTo}</div>
                  </div>
                  <span className="badge badge--active">{a.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {!loading && history.length > 0 && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card__header"><h3>History</h3></div>
          <div className="card__body">
            <div style={{ display: "grid", gap: 12 }}>
              {history.map((a) => (
                <div key={a.eventStaffId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", border: "1px solid var(--border)", borderRadius: "var(--radius)", opacity: 0.7 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.eventTitle}</div>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{a.eventRole.replace(/_/g, " ")} · {a.validFrom} – {a.validTo}</div>
                  </div>
                  <span className="badge badge--default">{a.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
