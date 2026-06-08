"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminApi } from "@/lib/api";
import type { OrganizerVerificationRes, PaginatedRes, VERIFICATION_STATUSES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

const STATUS_TABS: Array<{ label: string; value: string | null }> = [
  { label: "All", value: null },
  { label: "Pending", value: "PENDING" },
  { label: "Verified", value: "VERIFIED" },
  { label: "Rejected", value: "REJECTED" },
];

function statusBadge(s: string) {
  if (s === "VERIFIED") return "badge badge--verified";
  if (s === "REJECTED") return "badge badge--rejected";
  return "badge badge--pending";
}

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function OrganizersPage() {
  const { toast } = useToast();
  const [organizers, setOrganizers] = useState<OrganizerVerificationRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [detailModal, setDetailModal] = useState<OrganizerVerificationRes | null>(null);
  const [actionModal, setActionModal] = useState<{ org: OrganizerVerificationRes; approve: boolean } | null>(null);
  const [note, setNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrganizers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getOrganizers({
        searchValue: search,
        verificationStatus: statusFilter || undefined,
        page,
        size: pageSize,
      });
      const data = res.data as PaginatedRes<OrganizerVerificationRes>;
      setOrganizers(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load organizers", "error");
    } finally { setLoading(false); }
  }, [search, statusFilter, page, pageSize, toast]);

  useEffect(() => { fetchOrganizers(); }, [fetchOrganizers]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  function handleTabChange(val: string | null) {
    setStatusFilter(val);
    setPage(1);
  }

  async function handleApprovalToggle() {
    if (!actionModal) return;
    if (!actionModal.approve && !note.trim()) { toast("Rejection reason is required", "error"); return; }

    setActionLoading(true);
    try {
      await adminApi.toggleOrganizerApproval({
        id: actionModal.org.id,
        isApproved: actionModal.approve,
        note: note || undefined,
      });
      toast(actionModal.approve ? `${actionModal.org.fullName} approved` : `${actionModal.org.fullName} rejected`, "success");
      setActionModal(null);
      setNote("");
      fetchOrganizers();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setActionLoading(false); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Organizer Verification</h1>
          <p className="page__subtitle">Review and approve event organizer applications</p>
        </div>
      </div>

      {/* Status tabs */}
      <div className="tabs">
        {STATUS_TABS.map((tab) => (
          <button key={tab.label}
            className={`tabs__tab ${statusFilter === tab.value ? "tabs__tab--active" : ""}`}
            onClick={() => handleTabChange(tab.value)}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search organizers…"
                defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchOrganizers}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Organizer</th><th>Contact</th><th>Status</th><th>Applied</th><th>Reviewed</th><th style={{ width: 120 }}>Actions</th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : organizers.length === 0 ? (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <Icon name="shield" size={40} className="empty-state__icon" />
                    <p className="empty-state__text">No organizers found</p>
                    <p className="empty-state__hint">{statusFilter ? "Try a different filter" : "No organizer applications yet"}</p>
                  </div>
                </td></tr>
              ) : organizers.map((o) => (
                <tr key={o.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--accent-light)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, flexShrink: 0 }}>
                        {o.fullName?.charAt(0) || "O"}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{o.fullName}</div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>@{o.username}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>{o.email}</div>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{o.phoneNumber || "—"}</div>
                  </td>
                  <td><span className={statusBadge(o.verificationStatus)}>{o.verificationStatus}</span></td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(o.createdDate)}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                    {o.verifiedDate ? (<><div>{fmtDate(o.verifiedDate)}</div><div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>by {o.verifiedBy || "—"}</div></>) : "—"}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn btn--outline btn--sm" onClick={() => setDetailModal(o)} title="View">
                        <Icon name="eye" size={14} />
                      </button>
                      {o.verificationStatus === "PENDING" && (
                        <>
                          <button className="btn btn--success btn--sm" onClick={() => { setActionModal({ org: o, approve: true }); setNote(""); }} title="Approve">
                            <Icon name="check" size={14} />
                          </button>
                          <button className="btn btn--outline btn--sm" style={{ color: "var(--error)", borderColor: "var(--error)" }}
                            onClick={() => { setActionModal({ org: o, approve: false }); setNote(""); }} title="Reject">
                            <Icon name="x" size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && organizers.length > 0 && (
          <div className="pagination">
            <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalElements)} of {totalElements}</span>
            <div className="pagination__controls">
              <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="chevron-left" size={16} /></button>
              <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
              <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><Icon name="chevron-right" size={16} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal open={!!detailModal} onClose={() => setDetailModal(null)} title="Organizer Details" width="540px">
        {detailModal && (
          <div>
            <div style={{ display: "grid", gap: 14, marginBottom: 20 }}>
              {([
                ["Full Name", detailModal.fullName], ["Username", detailModal.username],
                ["Email", detailModal.email], ["Phone", detailModal.phoneNumber || "—"],
                ["Status", detailModal.verificationStatus], ["Applied", fmtDate(detailModal.createdDate)],
                ["Reviewed", fmtDate(detailModal.verifiedDate)], ["Reviewed By", detailModal.verifiedBy || "—"],
                ["Document ID", detailModal.verificationDocumentId?.toString() || "—"],
              ] as [string, string][]).map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                  <span style={{ color: "var(--text-tertiary)" }}>{l}</span><span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
            {detailModal.verificationNote && (
              <div style={{ fontSize: 13, color: "var(--text-secondary)", background: "var(--bg-subtle)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16 }}>
                <strong>Note:</strong> {detailModal.verificationNote}
              </div>
            )}
            {detailModal.verificationStatus === "PENDING" && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button className="btn btn--outline" onClick={() => { setActionModal({ org: detailModal, approve: false }); setDetailModal(null); setNote(""); }}>Reject</button>
                <button className="btn btn--success" onClick={() => { setActionModal({ org: detailModal, approve: true }); setDetailModal(null); setNote(""); }}>Approve</button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve/Reject Modal */}
      <Modal open={!!actionModal} onClose={() => setActionModal(null)} title={actionModal?.approve ? "Approve Organizer" : "Reject Organizer"}>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
          {actionModal?.approve
            ? <>Approve <strong>{actionModal.org.fullName}</strong> as an event organizer?</>
            : <>Reject <strong>{actionModal?.org.fullName}</strong>&apos;s organizer application. A reason is required.</>}
        </p>
        <div className="form-group">
          <label>{actionModal?.approve ? "Note (optional)" : "Rejection Reason"}</label>
          <textarea className="form-input" rows={3} placeholder={actionModal?.approve ? "Optional approval note…" : "Reason for rejection…"}
            value={note} onChange={(e) => setNote(e.target.value)} style={{ resize: "vertical" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="btn btn--outline" onClick={() => setActionModal(null)}>Cancel</button>
          <button className={`btn ${actionModal?.approve ? "btn--success" : "btn--danger"} ${actionLoading ? "btn--loading" : ""}`}
            disabled={actionLoading || (!actionModal?.approve && !note.trim())}
            onClick={handleApprovalToggle}>
            {actionModal?.approve ? "Approve" : "Reject"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
