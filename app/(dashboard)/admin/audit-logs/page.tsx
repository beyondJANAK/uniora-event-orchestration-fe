"use client";

import { useState, useEffect, useCallback } from "react";
import { auditLogApi } from "@/lib/api";
import type { AuditLogRes, AuditAction, PaginatedRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

const ALL_ACTIONS: Array<{ label: string; value: AuditAction | "" }> = [
  { label: "All",      value: "" },
  { label: "Insert",   value: "INSERT" },
  { label: "Update",   value: "UPDATE" },
  { label: "Delete",   value: "DELETE" },
  { label: "Truncate", value: "TRUNCATE" },
];

const ACTION_STYLE: Record<AuditAction, { badge: string; color: string }> = {
  INSERT:   { badge: "badge badge--active",   color: "#10b981" },
  UPDATE:   { badge: "badge badge--pending",  color: "#f59e0b" },
  DELETE:   { badge: "badge badge--rejected", color: "#ef4444" },
  TRUNCATE: { badge: "badge badge--rejected", color: "#ef4444" },
};

function fmtDate(d: string) {
  return new Date(d).toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

function changedPairs(log: AuditLogRes): Array<{ key: string; value: unknown }> {
  const src = log.action === "UPDATE" ? log.changedFields : log.rowData;
  if (!src) return [];
  return Object.entries(src).map(([key, value]) => ({ key, value }));
}

function truncate(val: unknown, max = 18): string {
  const s = val === null || val === undefined
    ? "null"
    : typeof val === "object" ? JSON.stringify(val) : String(val);
  return s.length > max ? s.slice(0, max) + "…" : s;
}

function JsonBlock({ data, maxHeight = 200 }: { data: Record<string, unknown> | null; maxHeight?: number }) {
  if (!data || Object.keys(data).length === 0)
    return <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>—</span>;
  return (
    <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-all", maxHeight, overflowY: "auto", background: "var(--bg-subtle)", borderRadius: 8, padding: "10px 12px" }}>
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6, marginTop: 16 }}>
      {children}
    </div>
  );
}

function DiffRow({ label, old: oldVal, next: nextVal }: { label: string; old?: unknown; next?: unknown }) {
  const changed = JSON.stringify(oldVal) !== JSON.stringify(nextVal);
  return (
    <tr style={{ borderBottom: "1px solid var(--border)" }}>
      <td style={{ padding: "6px 10px", fontWeight: 600, fontSize: 12, color: "var(--text-secondary)", whiteSpace: "nowrap", verticalAlign: "top" }}>{label}</td>
      <td style={{ padding: "6px 10px", fontSize: 12, fontFamily: "monospace", color: changed ? "#ef4444" : "var(--text)", background: changed ? "rgba(239,68,68,.06)" : undefined, verticalAlign: "top" }}>
        {oldVal === undefined || oldVal === null ? <em style={{ opacity: .5 }}>null</em> : String(oldVal)}
      </td>
      <td style={{ padding: "6px 10px", fontSize: 12, fontFamily: "monospace", color: changed ? "#10b981" : "var(--text)", background: changed ? "rgba(16,185,129,.06)" : undefined, verticalAlign: "top" }}>
        {nextVal === undefined || nextVal === null ? <em style={{ opacity: .5 }}>null</em> : String(nextVal)}
      </td>
    </tr>
  );
}

function DetailCard({ log }: { log: AuditLogRes }) {
  const style = ACTION_STYLE[log.action];
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, paddingBottom: 14, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
        <span className={style?.badge ?? "badge badge--default"} style={{ fontSize: 13, padding: "4px 12px" }}>{log.action}</span>
        <code style={{ fontSize: 13, fontWeight: 600 }}>{log.tableName}</code>
        <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>#{log.referenceId}</span>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text-secondary)" }}>{fmtDate(log.actionDate)}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {[
          { label: "Changed By",     value: log.actionBy ?? "—" },
          { label: "IP Address",     value: log.ipAddress ?? "—" },
          { label: "Transaction ID", value: log.txid ? String(log.txid) : "—" },
          { label: "Application",    value: log.applicationName ?? "—" },
          { label: "Rel ID",         value: log.relId ?? "—" },
          { label: "Ref ID",         value: log.referenceId },
        ].map(({ label, value }) => (
          <div key={label} style={{ background: "var(--bg-subtle)", borderRadius: 8, padding: "9px 12px" }}>
            <div style={{ fontSize: 10, color: "var(--text-secondary)", marginBottom: 3, textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</div>
            <div style={{ fontSize: 12, fontFamily: "monospace", wordBreak: "break-all" }}>{value}</div>
          </div>
        ))}
      </div>

      {log.action === "UPDATE" && log.changedFields && Object.keys(log.changedFields).length > 0 && (
        <>
          <SectionLabel>Changes (Before → After)</SectionLabel>
          <div style={{ overflowX: "auto", borderRadius: 8, border: "1px solid var(--border)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "var(--bg-subtle)" }}>
                  <th style={{ padding: "6px 10px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", width: 140 }}>Field</th>
                  <th style={{ padding: "6px 10px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#ef4444" }}>Before</th>
                  <th style={{ padding: "6px 10px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#10b981" }}>After</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(log.changedFields).map((key) => (
                  <DiffRow
                    key={key}
                    label={key}
                    old={(log.rowData as Record<string, unknown> | null)?.[key]}
                    next={(log.changedFields as Record<string, unknown>)[key]}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <SectionLabel>Row Data</SectionLabel>
      <JsonBlock data={log.rowData} />

      <SectionLabel>Changed Fields</SectionLabel>
      <JsonBlock data={log.changedFields} />

      <SectionLabel>New Data</SectionLabel>
      <JsonBlock data={log.newData} />
    </div>
  );
}

/** Compact inline field+value pills — max 2 shown, rest as count, never wraps */
function FieldPills({ pairs }: { pairs: Array<{ key: string; value: unknown }> }) {
  if (pairs.length === 0) return <span style={{ color: "var(--text-secondary)", fontSize: 13 }}>—</span>;
  const visible = pairs.slice(0, 2);
  const rest = pairs.length - visible.length;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "nowrap", overflow: "hidden" }}>
      {visible.map(({ key, value }) => (
        <span key={key} style={{ fontSize: 11, background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 4, padding: "1px 7px", fontFamily: "monospace", whiteSpace: "nowrap", flexShrink: 0, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis" }}>
          <span style={{ fontWeight: 600 }}>{key}</span>
          <span style={{ color: "var(--text-secondary)" }}>: </span>
          <span>{truncate(value)}</span>
        </span>
      ))}
      {rest > 0 && (
        <span style={{ fontSize: 11, color: "var(--text-secondary)", flexShrink: 0 }}>+{rest}</span>
      )}
    </div>
  );
}

export default function AuditLogsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<AuditLogRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<AuditAction | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const PAGE_SIZE = 20;

  // View detail modal
  const [detail, setDetail] = useState<AuditLogRes | null>(null);

  // History right drawer
  const [drawerLog, setDrawerLog] = useState<AuditLogRes | null>(null);
  const [history, setHistory] = useState<AuditLogRes[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  // View detail from within history drawer
  const [historyDetail, setHistoryDetail] = useState<AuditLogRes | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditLogApi.list({ searchValue: search, action: action || null, page, size: PAGE_SIZE });
      const data = res.data as PaginatedRes<AuditLogRes>;
      setLogs(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load audit logs", "error");
    } finally {
      setLoading(false);
    }
  }, [search, action, page, toast]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const fetchHistory = useCallback(async (tableName: string, referenceId: string, pg = 1) => {
    setHistoryLoading(true);
    try {
      const res = await auditLogApi.history({ tableName, referenceId, page: pg, size: 15 });
      const data = res.data as PaginatedRes<AuditLogRes>;
      setHistory(data.content || []);
      setHistoryTotalPages(data.totalPages || 1);
      setHistoryPage(pg);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load history", "error");
    } finally {
      setHistoryLoading(false);
    }
  }, [toast]);

  function openDrawer(log: AuditLogRes) {
    setDrawerLog(log);
    setHistoryDetail(null);
    setHistory([]);
    fetchHistory(log.tableName, log.referenceId, 1);
  }

  function closeDrawer() {
    setDrawerLog(null);
    setHistory([]);
    setHistoryDetail(null);
  }

  function handleActionTab(v: AuditAction | "") {
    setAction(v);
    setPage(1);
  }

  const start = (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, totalElements);

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Audit Logs</h1>
          <p className="page__subtitle">Latest change per record across all tables</p>
        </div>
        <button className="btn btn--outline btn--sm" onClick={fetchLogs}>
          <Icon name="refresh-cw" size={13} /> Refresh
        </button>
      </div>

      <div className="card">
        {/* ── Toolbar ── */}
        <div className="card__body" style={{ paddingBottom: 0 }}>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <div className="tabs" style={{ borderBottom: "none", marginBottom: 0 }}>
              {ALL_ACTIONS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  className={`tabs__tab${action === a.value ? " tabs__tab--active" : ""}`}
                  onClick={() => handleActionTab(a.value)}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="toolbar__right">
              <div className="search-bar">
                <div className="search-bar__icon"><Icon name="search" size={14} /></div>
                <input
                  className="form-input"
                  placeholder="Search by table name…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  style={{ padding: "6px 12px 6px 36px", fontSize: 13 }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Table ── */}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Table</th>
                <th>Ref ID</th>
                <th>Rel ID</th>
                <th>Action</th>
                <th>Changed Fields &amp; Values</th>
                <th>Changed By</th>
                <th>Application</th>
                <th>Last Action Date</th>
                <th>IP</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 10 }).map((__, j) => (
                      <td key={j}><div className="skeleton" style={{ height: 15, borderRadius: 4 }} /></td>
                    ))}
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <div className="empty-state" style={{ padding: "48px 0" }}>
                      <Icon name="list" size={36} className="empty-state__icon" />
                      <p className="empty-state__text">No audit logs found</p>
                      <p className="empty-state__hint">Try changing the search or action filter.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const pairs = changedPairs(log);
                  const style = ACTION_STYLE[log.action];
                  return (
                    <tr
                      key={log.id}
                      style={{ cursor: "pointer" }}
                      onClick={() => setDetail(log)}
                    >
                      <td><code style={{ fontSize: 12, background: "var(--bg-subtle)", padding: "2px 6px", borderRadius: 4 }}>{log.tableName}</code></td>
                      <td><code style={{ fontSize: 12 }}>{log.referenceId}</code></td>
                      <td>
                        <code style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                          {log.relId ?? <span style={{ opacity: .4 }}>—</span>}
                        </code>
                      </td>
                      <td><span className={style?.badge ?? "badge badge--default"}>{log.action}</span></td>
                      <td><FieldPills pairs={pairs} /></td>
                      <td style={{ fontSize: 13 }}>{log.actionBy ?? <span style={{ color: "var(--text-secondary)" }}>—</span>}</td>
                      <td style={{ fontSize: 12, color: "var(--text-secondary)" }}>{log.applicationName ?? "—"}</td>
                      <td style={{ fontSize: 12, whiteSpace: "nowrap" }}>{fmtDate(log.actionDate)}</td>
                      <td style={{ fontSize: 12, color: "var(--text-secondary)" }}>{log.ipAddress ?? "—"}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <span
                          role="button"
                          title="View history"
                          style={{ cursor: "pointer", color: "var(--text-secondary)", display: "inline-flex", padding: 4, borderRadius: 4, transition: "color .15s" }}
                          onClick={() => openDrawer(log)}
                          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text)")}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
                        >
                          <Icon name="clock" size={15} />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ── */}
        {!loading && totalElements > 0 && (
          <div className="pagination">
            <span className="pagination__info">Showing {start}–{end} of {totalElements}</span>
            <div className="pagination__controls">
              <button className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <Icon name="chevron-left" size={14} />
              </button>
              <span className="pagination__page">{page} / {totalPages}</span>
              <button className="btn btn--outline btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                <Icon name="chevron-right" size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ══ View detail modal ══ */}
      {detail && (
        <Modal open onClose={() => setDetail(null)} title="Audit Log Detail" width="760px">
          <DetailCard log={detail} />
        </Modal>
      )}

      {/* ══ History right drawer ══ */}
      {drawerLog && (
        <>
          <div className="drawer-overlay" onClick={closeDrawer} />
          <div className="drawer">
            <div className="drawer__header">
              {historyDetail ? (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <button className="btn btn--outline btn--sm" style={{ padding: "0 8px" }} onClick={() => setHistoryDetail(null)}>
                      <Icon name="chevron-left" size={14} />
                    </button>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>Entry Detail</div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)", fontFamily: "monospace" }}>{drawerLog.tableName} #{drawerLog.referenceId}</div>
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Change History</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", fontFamily: "monospace" }}>{drawerLog.tableName} #{drawerLog.referenceId}</div>
                </div>
              )}
              <button className="modal__close" onClick={closeDrawer}><Icon name="x" size={18} /></button>
            </div>

            <div className="drawer__body">
              {historyDetail ? (
                <DetailCard log={historyDetail} />
              ) : historyLoading ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="skeleton" style={{ height: 82, borderRadius: 10, marginBottom: 12 }} />
                  ))}
                </div>
              ) : history.length === 0 ? (
                <div className="empty-state" style={{ padding: "32px 0" }}>
                  <Icon name="clock" size={28} className="empty-state__icon" />
                  <p className="empty-state__text">No history found</p>
                </div>
              ) : (
                <>
                  {/* Timeline */}
                  <div style={{ position: "relative", paddingLeft: 28 }}>
                    {/* vertical connector */}
                    <div style={{ position: "absolute", left: 9, top: 10, bottom: 10, width: 2, background: "var(--border)" }} />

                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {history.map((entry, i) => {
                        const pairs = changedPairs(entry);
                        const astyle = ACTION_STYLE[entry.action];
                        return (
                          <div key={entry.id ?? i} style={{ position: "relative" }}>
                            {/* dot */}
                            <div style={{
                              position: "absolute", left: -24, top: 16,
                              width: 14, height: 14, borderRadius: "50%",
                              background: astyle?.color ?? "var(--text-secondary)",
                              border: "2px solid var(--surface)",
                              boxShadow: "0 0 0 2px var(--border)",
                            }} />

                            {/* card */}
                            <div
                              style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 14px", cursor: "pointer", transition: "border-color .15s, background .15s" }}
                              onClick={() => setHistoryDetail(entry)}
                              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLDivElement).style.background = "var(--surface-active, var(--bg-subtle))"; }}
                              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLDivElement).style.background = "var(--bg-subtle)"; }}
                            >
                              {/* row 1: action badge + date */}
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                                <span className={astyle?.badge ?? "badge badge--default"} style={{ fontSize: 11 }}>{entry.action}</span>
                                <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{fmtDate(entry.actionDate)}</span>
                              </div>

                              {/* row 2: meta grid — all columns from main table */}
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px", marginBottom: 10 }}>
                                {[
                                  { label: "Changed By",  value: entry.actionBy ?? "—" },
                                  { label: "Application", value: entry.applicationName ?? "—" },
                                  { label: "IP Address",  value: entry.ipAddress ?? "—" },
                                  { label: "Rel ID",      value: entry.relId ?? "—" },
                                  { label: "Ref ID",      value: entry.referenceId },
                                  { label: "Txn ID",      value: entry.txid ? String(entry.txid) : "—" },
                                ].map(({ label, value }) => (
                                  <div key={label} style={{ display: "flex", gap: 4, alignItems: "baseline", minWidth: 0 }}>
                                    <span style={{ fontSize: 11, color: "var(--text-secondary)", whiteSpace: "nowrap", flexShrink: 0 }}>{label}:</span>
                                    <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</span>
                                  </div>
                                ))}
                              </div>

                              {/* row 3: changed field pills */}
                              {pairs.length > 0 && (
                                <div style={{ paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                  <FieldPills pairs={pairs} />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {historyTotalPages > 1 && (
                    <div className="pagination" style={{ marginTop: 12 }}>
                      <div className="pagination__controls">
                        <button className="btn btn--outline btn--sm" disabled={historyPage <= 1}
                          onClick={() => fetchHistory(drawerLog.tableName, drawerLog.referenceId, historyPage - 1)}>
                          <Icon name="chevron-left" size={14} />
                        </button>
                        <span className="pagination__page">{historyPage} / {historyTotalPages}</span>
                        <button className="btn btn--outline btn--sm" disabled={historyPage >= historyTotalPages}
                          onClick={() => fetchHistory(drawerLog.tableName, drawerLog.referenceId, historyPage + 1)}>
                          <Icon name="chevron-right" size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
