"use client";

import { useState, useEffect, useCallback } from "react";
import { adminApi } from "@/lib/api";
import type { OrganizerVerificationRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function OrganizersPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [organizers, setOrganizers] = useState<OrganizerVerificationRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modals
  const [detailModal, setDetailModal] = useState<OrganizerVerificationRes | null>(null);
  const [rejectModal, setRejectModal] = useState<OrganizerVerificationRes | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrganizers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPendingOrganizers({ searchValue: search });
      if (Array.isArray(res.data)) {
        setOrganizers(res.data);
      } else if (res.data && "records" in res.data) {
        setOrganizers(res.data.records);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load organizers", "error");
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => { fetchOrganizers(); }, [fetchOrganizers]);

  async function handleApprove(org: OrganizerVerificationRes) {
    setActionLoading(true);
    try {
      await adminApi.approveOrganizer(org.id);
      toast(`${org.fullName} has been verified as an organizer`, "success");
      fetchOrganizers();
      setDetailModal(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to approve", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject() {
    if (!rejectModal) return;
    if (!rejectNote.trim()) { toast("Please provide a reason for rejection", "error"); return; }
    setActionLoading(true);
    try {
      await adminApi.rejectOrganizer(rejectModal.id, rejectNote);
      toast(`${rejectModal.fullName} has been rejected`, "info");
      setRejectModal(null); setRejectNote("");
      fetchOrganizers();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to reject", "error");
    } finally {
      setActionLoading(false);
    }
  }

  const filtered = organizers.filter((o) => {
    if (tab === "pending") return o.verificationStatus === "PENDING";
    return true;
  });

  const pendingCount = organizers.filter((o) => o.verificationStatus === "PENDING").length;

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Organizer Verification</h1>
          <p className="page__subtitle">
            Review and approve event organizer applications
          </p>
        </div>
        {pendingCount > 0 && (
          <div style={{
            background: "var(--warning-light)", color: "var(--warning)",
            padding: "8px 16px", borderRadius: "var(--radius-sm)",
            fontSize: 14, fontWeight: 500, display: "flex", alignItems: "center", gap: 8,
          }}>
            <Icon name="clock" size={16} />
            {pendingCount} pending {pendingCount === 1 ? "application" : "applications"}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tabs__tab ${tab === "pending" ? "tabs__tab--active" : ""}`}
          onClick={() => setTab("pending")}>
          Pending {pendingCount > 0 && `(${pendingCount})`}
        </button>
        <button className={`tabs__tab ${tab === "all" ? "tabs__tab--active" : ""}`}
          onClick={() => setTab("all")}>
          All Organizers
        </button>
      </div>

      {/* Search */}
      <div className="toolbar" style={{ marginBottom: 20 }}>
        <div className="search-bar">
          <div className="search-bar__icon"><Icon name="search" size={18} /></div>
          <input type="text" className="form-input" placeholder="Search organizers…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="toolbar__right">
          <button className="btn btn--outline btn--sm" onClick={fetchOrganizers}>
            <Icon name="refresh" size={16} /> Refresh
          </button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div style={{ display: "grid", gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 100, borderRadius: "var(--radius)" }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="card__body">
            <div className="empty-state">
              <Icon name="shield" size={40} className="empty-state__icon" />
              <p className="empty-state__text">
                {tab === "pending" ? "No pending verifications" : "No organizers found"}
              </p>
              <p className="empty-state__hint">
                {tab === "pending"
                  ? "All organizer applications have been processed"
                  : "No organizers have registered yet"}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {filtered.map((org) => (
            <div key={org.id} className="verification-card">
              <div className="verification-card__avatar">
                {org.fullName?.charAt(0) || "O"}
              </div>
              <div className="verification-card__info">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="verification-card__name">{org.fullName}</span>
                  <span className={`badge badge--${org.verificationStatus.toLowerCase()}`}>
                    {org.verificationStatus}
                  </span>
                </div>
                <div className="verification-card__meta">
                  {org.email} · {org.phoneNumber || "No phone"} · @{org.username}
                </div>
                <div className="verification-card__date">
                  Applied {fmtDate(org.createdDate)}
                  {org.verifiedDate && ` · Reviewed ${fmtDate(org.verifiedDate)}`}
                </div>
                {org.verificationNote && (
                  <div style={{
                    marginTop: 8, fontSize: 13, color: "var(--text-secondary)",
                    background: "var(--bg-subtle)", padding: "8px 12px",
                    borderRadius: "var(--radius-sm)",
                  }}>
                    <strong>Note:</strong> {org.verificationNote}
                  </div>
                )}
                <div className="verification-card__actions">
                  <button className="btn btn--outline btn--sm"
                    onClick={() => setDetailModal(org)}>
                    <Icon name="eye" size={14} /> View Details
                  </button>
                  {org.verificationDocumentUrl && (
                    <a href={org.verificationDocumentUrl} target="_blank" rel="noopener noreferrer"
                      className="btn btn--outline btn--sm">
                      <Icon name="file-text" size={14} /> View Document
                    </a>
                  )}
                  {org.verificationStatus === "PENDING" && (
                    <>
                      <button className="btn btn--success btn--sm"
                        onClick={() => handleApprove(org)} disabled={actionLoading}>
                        <Icon name="check" size={14} /> Approve
                      </button>
                      <button className="btn btn--outline btn--sm"
                        style={{ color: "var(--error)", borderColor: "var(--error)" }}
                        onClick={() => { setRejectModal(org); setRejectNote(""); }}>
                        <Icon name="x" size={14} /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal open={!!detailModal} onClose={() => setDetailModal(null)}
        title="Organizer Application" width="540px">
        {detailModal && (
          <div>
            <div style={{ display: "grid", gap: 14, marginBottom: 24 }}>
              {([
                ["Full Name", detailModal.fullName],
                ["Username", detailModal.username],
                ["Email", detailModal.email],
                ["Phone", detailModal.phoneNumber || "—"],
                ["Status", detailModal.verificationStatus],
                ["Applied", fmtDate(detailModal.createdDate)],
                ["Reviewed", fmtDate(detailModal.verifiedDate)],
              ] as [string, string][]).map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                  <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>

            {detailModal.verificationDocumentUrl && (
              <a href={detailModal.verificationDocumentUrl} target="_blank" rel="noopener noreferrer"
                className="btn btn--outline" style={{ marginBottom: 16, width: "100%" }}>
                <Icon name="download" size={16} /> Download Verification Document
              </a>
            )}

            {detailModal.verificationNote && (
              <div style={{
                fontSize: 13, color: "var(--text-secondary)", background: "var(--bg-subtle)",
                padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16,
              }}>
                <strong>Admin Note:</strong> {detailModal.verificationNote}
              </div>
            )}

            {detailModal.verificationStatus === "PENDING" && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button className="btn btn--outline"
                  onClick={() => { setRejectModal(detailModal); setDetailModal(null); setRejectNote(""); }}>
                  Reject
                </button>
                <button className={`btn btn--success ${actionLoading ? "btn--loading" : ""}`}
                  disabled={actionLoading} onClick={() => handleApprove(detailModal)}>
                  Approve Organizer
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Application">
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
          Rejecting <strong>{rejectModal?.fullName}</strong>&apos;s organizer application.
          Please provide a reason — this will be visible to the applicant.
        </p>
        <div className="form-group">
          <label>Rejection Reason</label>
          <textarea className="form-input" rows={3} placeholder="e.g. Documents are unclear, please re-upload…"
            value={rejectNote} onChange={(e) => setRejectNote(e.target.value)}
            style={{ resize: "vertical" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button className="btn btn--outline" onClick={() => setRejectModal(null)}>Cancel</button>
          <button className={`btn btn--danger ${actionLoading ? "btn--loading" : ""}`}
            disabled={actionLoading || !rejectNote.trim()} onClick={handleReject}>
            Reject Application
          </button>
        </div>
      </Modal>
    </div>
  );
}
