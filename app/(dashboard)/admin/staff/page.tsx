"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminStaffApi } from "@/lib/api";
import type { StaffIdentityRes, EventStaffRes, PaginatedRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

const PAGE_SIZE = 10;

function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function fmtDateTime(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function statusBadge(s: string) {
  if (s === "ACCEPTED" || s === "ACTIVE") return "badge badge--active";
  if (s === "INVITED" || s === "PENDING") return "badge badge--pending";
  if (s === "REMOVED" || s === "DECLINED" || s === "EXPIRED") return "badge badge--rejected";
  return "badge badge--default";
}

export default function AdminStaffPage() {
  const { toast } = useToast();
  const [result, setResult] = useState<PaginatedRes<StaffIdentityRes> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<StaffIdentityRes | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fetchStaff = useCallback(async (q: string, p: number) => {
    setLoading(true);
    try {
      const res = await adminStaffApi.list({ searchValue: q, page: p, size: PAGE_SIZE });
      setResult(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load staff", "error");
    } finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { fetchStaff("", 1); }, [fetchStaff]);

  function handleSearch(v: string) {
    setSearch(v);
    setPage(1);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => fetchStaff(v, 1), 400);
  }

  function goToPage(p: number) {
    setPage(p);
    fetchStaff(search, p);
  }

  async function openDetail(id: number) {
    setDetailLoading(true);
    try {
      const res = await adminStaffApi.getById(id);
      setDetail(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load detail", "error");
    } finally { setDetailLoading(false); }
  }

  const staff = result?.content ?? [];
  const totalPages = result?.totalPages ?? 1;
  const totalElements = result?.totalElements ?? 0;
  const from = totalElements === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, Number(totalElements));

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Staff Management</h1>
          <p className="page__subtitle">All staff identities and their event assignment history</p>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search by name or email…" value={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={() => fetchStaff(search, page)}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Total Assignments</th><th style={{ width: 80 }}></th></tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>)}</tr>
              )) : staff.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="users" size={40} className="empty-state__icon" /><p className="empty-state__text">No staff found</p></div></td></tr>
              ) : staff.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500, fontSize: 14 }}>{s.fullName}</td>
                  <td style={{ fontSize: 13 }}>{s.email}</td>
                  <td style={{ fontSize: 13 }}>{s.phone || "—"}</td>
                  <td style={{ fontSize: 13 }}>{fmtDate(s.createdDate)}</td>
                  <td style={{ fontSize: 13 }}>{s.totalAssignments}</td>
                  <td>
                    <button className="btn btn--outline btn--sm" onClick={() => openDetail(s.id)} title="View history"><Icon name="eye" size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && totalElements > 0 && (
          <div className="pagination">
            <span className="pagination__info">
              Showing {from}–{to} of {Number(totalElements).toLocaleString()}
            </span>
            <div className="pagination__controls">
              <button className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                <Icon name="chevron-left" size={15} />
              </button>
              <span className="pagination__page">{page} / {totalPages}</span>
              <button className="btn btn--outline btn--sm" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
                <Icon name="chevron-right" size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal open={!!detail || detailLoading} onClose={() => setDetail(null)} title="Staff History" width="700px">
        {detailLoading ? <div className="skeleton" style={{ height: 200 }} /> : detail && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20, padding: "12px 16px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}>
              <div>
                <p style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Name</p>
                <p style={{ fontWeight: 600 }}>{detail.fullName}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Email</p>
                <p>{detail.email}</p>
              </div>
              {detail.phone && (
                <div>
                  <p style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Phone</p>
                  <p>{detail.phone}</p>
                </div>
              )}
              <div>
                <p style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Total Assignments</p>
                <p>{detail.totalAssignments}</p>
              </div>
            </div>

            <h4 style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Assignment History</h4>
            {(detail.history || []).length === 0 ? (
              <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>No assignments on record.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Event</th><th>Role</th><th>Status</th><th>Assigned</th><th>Responded</th><th>Removed</th></tr>
                  </thead>
                  <tbody>
                    {(detail.history || []).map((h: EventStaffRes) => (
                      <tr key={h.id}>
                        <td style={{ fontSize: 12 }}>Event #{h.eventId}</td>
                        <td style={{ fontSize: 12 }}>{h.eventRole?.replace(/_/g, " ") || "—"}</td>
                        <td><span className={statusBadge(h.status || "")}>{h.status || "—"}</span></td>
                        <td style={{ fontSize: 12 }}>{fmtDateTime(h.assignedDate)}</td>
                        <td style={{ fontSize: 12 }}>{fmtDateTime(h.respondedAt)}</td>
                        <td style={{ fontSize: 12 }}>{h.removedAt ? fmtDateTime(h.removedAt) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
