"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { staffLoginApi, volunteerTaskApi, getStaffIdentity, clearStaffSession } from "@/lib/api";
import type { StaffAssignmentRes, VolunteerTaskRes, UpdateTaskStatusReq } from "@/lib/types";
import Icon from "@/components/icon";

export default function StaffDashboardPage() {
  const router = useRouter();
  const [identity, setIdentity] = useState<{ staffIdentityId: number; fullName: string; email: string } | null>(null);
  const [assignments, setAssignments] = useState<StaffAssignmentRes[]>([]);
  const [tasks, setTasks] = useState<VolunteerTaskRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingTask, setUpdatingTask] = useState<number | null>(null);

  useEffect(() => {
    const id = getStaffIdentity();
    if (!id) { router.replace("/login"); return; }
    setIdentity(id);
    Promise.all([
      staffLoginApi.getMyAssignments(),
      volunteerTaskApi.getMyTasks(),
    ]).then(([assignRes, taskRes]) => {
      setAssignments(assignRes.data);
      setTasks(taskRes.data || []);
    }).catch((err) => setError(err instanceof Error ? err.message : "Failed to load data"))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleUpdateTaskStatus(taskId: number, status: UpdateTaskStatusReq["status"]) {
    setUpdatingTask(taskId);
    try {
      const res = await volunteerTaskApi.updateMyStatus(taskId, { status });
      setTasks((prev) => prev.map((t) => t.id === taskId ? res.data : t));
    } catch {
      // silent — task row stays unchanged
    } finally { setUpdatingTask(null); }
  }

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
                <div key={a.eventStaffId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", border: "1px solid var(--border)", borderRadius: "var(--radius)", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{a.eventTitle}</div>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{a.eventRole.replace(/_/g, " ")} · valid {a.validFrom} – {a.validTo}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span className="badge badge--active">{a.status}</span>
                    <button className="btn btn--outline btn--sm" onClick={() => router.push(`/staff/chat?eventId=${a.eventId}&eventTitle=${encodeURIComponent(a.eventTitle ?? "")}`)}>
                      <Icon name="message-circle" size={14} /> Team Chat
                    </button>
                    {a.canScanTickets && (
                      <button className="btn btn--primary btn--sm" onClick={() => router.push(`/staff/scan?eventId=${a.eventId}&eventTitle=${encodeURIComponent(a.eventTitle ?? "")}`)}>
                        <Icon name="search" size={14} /> Scan Tickets
                      </button>
                    )}
                  </div>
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

      {!loading && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card__header"><h3>My Tasks</h3></div>
          <div className="card__body">
            {tasks.length === 0 ? (
              <div className="empty-state">
                <Icon name="users" size={32} />
                <p>No tasks assigned to you yet.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {tasks.map((t) => (
                  <div key={t.id} style={{ padding: "12px 16px", border: "1px solid var(--border)", borderRadius: "var(--radius)", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</div>
                      {t.eventTitle && <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{t.eventTitle}</div>}
                      {t.description && <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>{t.description}</div>}
                      {t.dueAt && <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>Due: {new Date(t.dueAt).toLocaleString()}</div>}
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span className={`badge ${t.status === "COMPLETED" ? "badge--active" : t.status === "IN_PROGRESS" ? "badge--customer" : "badge--default"}`}>
                        {t.status.replace("_", " ")}
                      </span>
                      {t.status !== "COMPLETED" && (
                        <select
                          className="form-select"
                          style={{ height: 30, fontSize: 12, padding: "0 8px", minWidth: 110 }}
                          value={t.status}
                          disabled={updatingTask === t.id}
                          onChange={(e) => handleUpdateTaskStatus(t.id, e.target.value as "PENDING" | "IN_PROGRESS" | "COMPLETED")}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
