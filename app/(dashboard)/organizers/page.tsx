"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminApi, storageApi } from "@/lib/api";
import type { OrganizerVerificationRes, PaginatedRes } from "@/lib/types";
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

type DocBlob = { url: string; mimeType: string; filename: string };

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

  const [docBlob, setDocBlob] = useState<DocBlob | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const fetchOrganizers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getOrganizers({ searchValue: search, verificationStatus: statusFilter || undefined, page, size: pageSize });
      const data = res.data as PaginatedRes<OrganizerVerificationRes>;
      setOrganizers(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load organizers", "error");
    } finally { setLoading(false); }
  }, [search, statusFilter, page, pageSize, toast]);

  useEffect(() => { fetchOrganizers(); }, [fetchOrganizers]);

  useEffect(() => {
    const docId = detailModal?.verificationDocumentId;
    if (!docId) { setDocBlob(null); setDocError(false); return; }

    let cancelled = false;
    setDocLoading(true);
    setDocBlob(null);
    setDocError(false);

    storageApi.getDocumentFile(docId)
      .then(result => { if (!cancelled) setDocBlob(result); })
      .catch(() => { if (!cancelled) setDocError(true); })
      .finally(() => { if (!cancelled) setDocLoading(false); });

    return () => { cancelled = true; };
  }, [detailModal?.verificationDocumentId]);

  function closeDetailModal() {
    if (docBlob) URL.revokeObjectURL(docBlob.url);
    setDocBlob(null);
    setDocError(false);
    setPreviewOpen(false);
    setDetailModal(null);
  }

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  function handleTabChange(val: string | null) { setStatusFilter(val); setPage(1); }

  async function handleApprovalToggle() {
    if (!actionModal) return;
    if (!actionModal.approve && !note.trim()) { toast("Rejection reason is required", "error"); return; }
    setActionLoading(true);
    try {
      await adminApi.toggleOrganizerApproval({ id: actionModal.org.id, isApproved: actionModal.approve, note: note || undefined });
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

      <div className="tabs">
        {STATUS_TABS.map((tab) => (
          <button key={tab.label} className={`tabs__tab ${statusFilter === tab.value ? "tabs__tab--active" : ""}`}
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
            <thead>
              <tr><th>Organizer</th><th>Contact</th><th>Status</th><th>Applied</th><th>Reviewed</th><th style={{ width: 60 }}></th></tr>
            </thead>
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
                    <button className="btn btn--outline btn--sm" onClick={() => setDetailModal(o)} title="View details">
                      <Icon name="eye" size={14} />
                    </button>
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
      <Modal open={!!detailModal} onClose={closeDetailModal} title="Organizer Details" width="580px">
        {detailModal && (
          <div>
            <div style={{ display: "grid", gap: 12, marginBottom: 20 }}>
              {([
                ["Full Name", detailModal.fullName],
                ["Username", detailModal.username],
                ["Email", detailModal.email],
                ["Phone", detailModal.phoneNumber || "—"],
                ["Status", detailModal.verificationStatus],
                ["Applied", fmtDate(detailModal.createdDate)],
                ["Reviewed", fmtDate(detailModal.verifiedDate)],
                ["Reviewed By", detailModal.verifiedBy || "—"],
              ] as [string, string][]).map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                  <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>

            {/* Verification Document */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>
                Verification Document
              </div>
              {docLoading ? (
                <div className="skeleton" style={{ height: 180, borderRadius: "var(--radius-sm)" }} />
              ) : docError ? (
                <div style={{ padding: "20px", textAlign: "center", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--error)" }}>
                  Failed to load document
                </div>
              ) : docBlob ? (
                <div className="doc-preview" onClick={() => setPreviewOpen(true)}>
                  {docBlob.mimeType.startsWith("image/") ? (
                    <img src={docBlob.url} alt="Verification document" className="doc-preview__media"
                      style={{ maxHeight: 210, objectFit: "contain", background: "var(--bg-muted)" }} />
                  ) : docBlob.mimeType === "application/pdf" ? (
                    <iframe src={docBlob.url} className="doc-preview__media" style={{ height: 210, border: "none" }}
                      title="Verification document" />
                  ) : (
                    <div className="doc-preview__file">
                      <Icon name="file-text" size={38} />
                      <span>{docBlob.filename}</span>
                    </div>
                  )}
                  <div className="doc-preview__overlay">
                    <span className="doc-preview__overlay-pill">
                      <Icon name="eye" size={13} /> Preview &amp; Download
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ padding: "20px", textAlign: "center", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", fontSize: 13, color: "var(--text-tertiary)" }}>
                  No verification document uploaded
                </div>
              )}
            </div>

            {detailModal.verificationNote && (
              <div style={{ fontSize: 13, color: "var(--text-secondary)", background: "var(--bg-subtle)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16 }}>
                <strong>Note:</strong> {detailModal.verificationNote}
              </div>
            )}

            {detailModal.verificationStatus === "PENDING" && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button className="btn btn--outline" style={{ color: "var(--error)", borderColor: "var(--error)" }}
                  onClick={() => { const org = detailModal; closeDetailModal(); setActionModal({ org, approve: false }); setNote(""); }}>
                  Reject
                </button>
                <button className="btn btn--success"
                  onClick={() => { const org = detailModal; closeDetailModal(); setActionModal({ org, approve: true }); setNote(""); }}>
                  Approve
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Full Document Preview Modal */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)}
        title={docBlob?.filename || "Document Preview"} width="min(92vw, 840px)">
        {docBlob && (
          <div>
            <div style={{ borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border)" }}>
              {docBlob.mimeType.startsWith("image/") ? (
                <img src={docBlob.url} alt="Document preview"
                  style={{ width: "100%", maxHeight: "72vh", objectFit: "contain", display: "block", background: "var(--bg-subtle)" }} />
              ) : (
                <iframe src={docBlob.url}
                  style={{ width: "100%", height: "72vh", border: "none", display: "block" }}
                  title="Document preview" />
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <a href={docBlob.url} download={docBlob.filename} className="btn btn--primary">
                <Icon name="download" size={16} /> Download
              </a>
            </div>
          </div>
        )}
      </Modal>

      {/* Approve / Reject Modal */}
      <Modal open={!!actionModal} onClose={() => setActionModal(null)}
        title={actionModal?.approve ? "Approve Organizer" : "Reject Organizer"}>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
          {actionModal?.approve
            ? <>Approve <strong>{actionModal.org.fullName}</strong> as an event organizer?</>
            : <>Reject <strong>{actionModal?.org.fullName}</strong>&apos;s application. A reason is required.</>}
        </p>
        <div className="form-group">
          <label>{actionModal?.approve ? "Note (optional)" : "Rejection Reason"}</label>
          <textarea className="form-input" rows={3}
            placeholder={actionModal?.approve ? "Optional approval note…" : "Reason for rejection…"}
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
