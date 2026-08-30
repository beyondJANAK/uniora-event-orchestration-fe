"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { notificationTemplateApi, notificationAdminApi, adminApi, reportApi } from "@/lib/api";
import type {
  NotificationTemplateRes, NotificationLogRes, PaginatedRes, NotificationTemplateReq,
  DropdownRes, NotificationTemplateName, NotificationChannel, BroadcastTarget, EventReportRow,
} from "@/lib/types";
import { NOTIFICATION_TEMPLATE_NAMES, RESERVED_NOTIFICATION_VARIABLES, USER_TYPES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";
import SearchableSelect from "@/components/searchable-select";
import RichTextEditor from "@/components/rich-text-editor";
import ActionsMenu from "@/components/actions-menu";

const NOTIF_TYPES = ["EMAIL", "IN_APP"] as const;
const LOG_STATUSES = ["PENDING", "SENT", "FAILED", "READ"] as const;

function fmtDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function statusBadge(s: string) {
  if (s === "SENT") return "badge badge--active";
  if (s === "READ") return "badge badge--verified";
  if (s === "FAILED") return "badge badge--rejected";
  return "badge badge--pending";
}

function renderPreview(template: string, vars: Record<string, string>) {
  let out = template;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{{${k}}}`).join(v || `{{${k}}}`);
  }
  return out;
}

function parseVariables(variables: string | null | undefined): string[] {
  if (!variables) return [];
  return variables.split(",").map((v) => v.trim()).filter(Boolean);
}

type Tab = "templates" | "logs" | "send";

export default function NotificationsPage() {
  const [tab, setTab] = useState<Tab>("templates");

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Notifications</h1>
        <p className="page__subtitle">Manage templates, view logs, and send notifications</p>
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        {(["templates", "logs", "send"] as Tab[]).map((t) => (
          <button key={t} className={`tabs__tab ${tab === t ? "tabs__tab--active" : ""}`} onClick={() => setTab(t)}>
            <Icon name={t === "templates" ? "file-text" : t === "logs" ? "clock" : "send"} size={15} />
            {t === "templates" ? "Templates" : t === "logs" ? "Notification Logs" : "Send Notification"}
          </button>
        ))}
      </div>

      {tab === "templates" && <TemplatesTab />}
      {tab === "logs" && <LogsTab />}
      {tab === "send" && <SendTab />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Templates Tab
// ─────────────────────────────────────────────────────────────────────────────

function TemplatesTab() {
  const { toast } = useToast();
  const [templates, setTemplates] = useState<NotificationTemplateRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;

  const [editTemplate, setEditTemplate] = useState<NotificationTemplateRes | null>(null);
  const [viewTemplate, setViewTemplate] = useState<NotificationTemplateRes | null>(null);
  const [deleteTemplate, setDeleteTemplate] = useState<NotificationTemplateRes | null>(null);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationTemplateApi.getPage({ searchValue: search, page, size: pageSize });
      const data = res.data as PaginatedRes<NotificationTemplateRes>;
      setTemplates(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load templates", "error");
    } finally { setLoading(false); }
  }, [search, page, pageSize, toast]);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handleToggle(t: NotificationTemplateRes) {
    try {
      await notificationTemplateApi.toggle(t.id);
      toast(`Template ${t.active ? "disabled" : "enabled"}`, "success");
      fetchTemplates();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  async function handleDelete() {
    if (!deleteTemplate) return;
    try {
      await notificationTemplateApi.delete(deleteTemplate.id);
      toast("Template deleted", "success");
      setDeleteTemplate(null);
      fetchTemplates();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <>
      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search templates…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchTemplates}><Icon name="refresh" size={16} /></button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Channels</th><th>Subject</th><th style={{ width: 90 }}>Status</th><th>Updated</th><th style={{ width: 60 }}></th></tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>)}</tr>
              )) : templates.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="file-text" size={40} className="empty-state__icon" /><p className="empty-state__text">No templates found</p></div></td></tr>
              ) : templates.map((t, idx) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500, fontSize: 14 }}>{t.name}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      {t.emailBody && <span className="badge badge--default">EMAIL</span>}
                      {t.inAppBody && <span className="badge badge--default">IN_APP</span>}
                    </div>
                  </td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{t.emailSubject || "—"}</td>
                  <td>
                    <label className={`toggle-switch${t.active ? " toggle-switch--on" : ""}`} title={t.active ? "Disable template" : "Enable template"}>
                      <input type="checkbox" checked={t.active} onChange={() => handleToggle(t)} />
                      <span className="toggle-switch__track" />
                    </label>
                  </td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(t.modifiedDate)}</td>
                  <ActionsMenu alignUp={idx === templates.length - 1}>
                    <button className="actions-menu__item" onClick={() => setViewTemplate(t)}><Icon name="eye" size={15} /> View</button>
                    <button className="actions-menu__item" onClick={() => setEditTemplate(t)}><Icon name="edit" size={15} /> Edit</button>
                    <div className="actions-menu__divider" />
                    <button className="actions-menu__item actions-menu__item--danger" onClick={() => setDeleteTemplate(t)}>
                      <Icon name="trash" size={15} /> Delete
                    </button>
                  </ActionsMenu>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && templates.length > 0 && (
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

      <TemplateFormModal open={!!editTemplate} template={editTemplate ?? undefined} onClose={() => setEditTemplate(null)} onSuccess={() => { setEditTemplate(null); fetchTemplates(); }} />

      <Modal open={!!viewTemplate} onClose={() => setViewTemplate(null)} title="Template Details" width="600px">
        {viewTemplate && <TemplateDetails t={viewTemplate} />}
      </Modal>

      <Modal open={!!deleteTemplate} onClose={() => setDeleteTemplate(null)} title="Delete Template">
        <div className="confirm-dialog__message">
          Delete template <strong>{deleteTemplate?.name}</strong>? This cannot be undone.
        </div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteTemplate(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>
    </>
  );
}

function TemplateDetails({ t }: { t: NotificationTemplateRes }) {
  const { toast } = useToast();
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (!t.emailBody) { setEmailPreviewHtml(null); return; }
    let cancelled = false;
    setPreviewLoading(true);
    notificationTemplateApi.previewEmail(t.emailBody)
      .then((res) => { if (!cancelled) setEmailPreviewHtml(res.data); })
      .catch((err) => { if (!cancelled) toast(err instanceof Error ? err.message : "Failed to render preview", "error"); })
      .finally(() => { if (!cancelled) setPreviewLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.id, t.emailBody]);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {([["Name", t.name], ["Email Subject", t.emailSubject || "—"], ["Variables", t.variables || "—"], ["Description", t.description || "—"], ["Status", t.active ? "Active" : "Inactive"]] as [string, string][]).map(([l, v]) => (
        <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
          <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
          <span style={{ fontWeight: 500 }}>{v}</span>
        </div>
      ))}
      {t.emailBody && (
        <div>
          <div style={{ fontSize: 13, color: "var(--text-tertiary)", marginBottom: 8 }}>
            Email — exactly as the recipient will see it
          </div>
          {previewLoading ? (
            <div className="skeleton" style={{ height: 220, borderRadius: 6 }} />
          ) : emailPreviewHtml ? (
            <iframe srcDoc={emailPreviewHtml} title="Email preview"
              style={{ width: "100%", height: 380, border: "1px solid var(--border)", borderRadius: 6, background: "#fff" }} />
          ) : (
            <div style={{ padding: 16, textAlign: "center", color: "var(--error)", fontSize: 13 }}>Failed to render preview</div>
          )}
        </div>
      )}
      {t.inAppBody && (
        <div>
          <div style={{ fontSize: 13, color: "var(--text-tertiary)", marginBottom: 8 }}>In-App Body</div>
          <div style={{ background: "var(--bg-subtle)", borderRadius: 6, padding: 12, fontSize: 13 }}
            dangerouslySetInnerHTML={{ __html: t.inAppBody }} />
        </div>
      )}
    </div>
  );
}

function TemplateFormModal({ open, template, onClose, onSuccess }: {
  open: boolean;
  template?: NotificationTemplateRes;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<Omit<NotificationTemplateReq, "id">>({
    name: NOTIFICATION_TEMPLATE_NAMES[0], emailSubject: "", emailBody: "", inAppBody: "", variables: "", description: "",
  });

  useEffect(() => {
    if (template) {
      setForm({
        name: template.name as NotificationTemplateName,
        emailSubject: template.emailSubject || "",
        emailBody: template.emailBody || "",
        inAppBody: template.inAppBody || "",
        variables: template.variables || "",
        description: template.description || "",
      });
    }
  }, [template, open]);

  async function submit() {
    if (!template) return;
    if (!form.emailBody?.trim() && !form.inAppBody?.trim()) {
      toast("Provide content for at least one channel (email or in-app)", "error"); return;
    }
    setLoading(true);
    try {
      await notificationTemplateApi.update({ ...form, id: template.id });
      toast("Template updated", "success");
      onSuccess();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit Template" width="700px">
      <div className="form-group">
        <label>Template Name</label>
        <select className="form-select" value={form.name} disabled>
          {NOTIFICATION_TEMPLATE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Variables</label>
        <input className="form-input" value={form.variables} onChange={(e) => setForm({ ...form, variables: e.target.value })}
          placeholder="e.g. userName,resetLink" />
        <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>Comma-separated variable names used as <code style={{ fontSize: 11 }}>{"{{name}}"}</code> placeholders below.</div>
      </div>
      <div className="form-group">
        <label>Description</label>
        <input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Internal description" />
      </div>

      <div className="form-group">
        <label>Email Subject</label>
        <input className="form-input" value={form.emailSubject} onChange={(e) => setForm({ ...form, emailSubject: e.target.value })} placeholder="Email subject line" />
      </div>
      <div className="form-group">
        <label>Email Body</label>
        <RichTextEditor value={form.emailBody || ""} onChange={(html) => setForm({ ...form, emailBody: html })}
          placeholder="Hi {{userName}}, click {{resetLink}} to reset your password." rows={7} />
      </div>
      <div className="form-group">
        <label>In-App Body</label>
        <RichTextEditor value={form.inAppBody || ""} onChange={(html) => setForm({ ...form, inAppBody: html })}
          placeholder="Short message shown in the in-app notification bell." rows={3} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>
          Update
        </button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Logs Tab
// ─────────────────────────────────────────────────────────────────────────────

function LogsTab() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<NotificationLogRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;
  const [viewLog, setViewLog] = useState<NotificationLogRes | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationAdminApi.getLogs({ searchValue: search, type: typeFilter || undefined, status: statusFilter || undefined, page, size: pageSize });
      const data = res.data as PaginatedRes<NotificationLogRes>;
      setLogs(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load logs", "error");
    } finally { setLoading(false); }
  }, [search, typeFilter, statusFilter, page, pageSize, toast]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  return (
    <>
      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search by template name…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <select className="form-select" style={{ width: 130 }} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
                <option value="">All Types</option>
                {NOTIF_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select className="form-select" style={{ width: 140 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option value="">All Statuses</option>
                {LOG_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button className="btn btn--outline btn--sm" onClick={fetchLogs}><Icon name="refresh" size={16} /></button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>User ID</th><th>Template</th><th>Type</th><th>Status</th><th>Subject</th><th>Sent At</th><th style={{ width: 60 }}></th></tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 7 }).map((_, j) => <td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>)}</tr>
              )) : logs.length === 0 ? (
                <tr><td colSpan={7}><div className="empty-state"><Icon name="clock" size={40} className="empty-state__icon" /><p className="empty-state__text">No notification logs</p></div></td></tr>
              ) : logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ fontSize: 13 }}>{l.userId}</td>
                  <td style={{ fontWeight: 500, fontSize: 14 }}>{l.templateName}</td>
                  <td><span className="badge badge--default">{l.type}</span></td>
                  <td><span className={statusBadge(l.status)}>{l.status}</span></td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{l.subject || "—"}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(l.createdDate)}</td>
                  <td>
                    <button className="btn btn--outline btn--sm" style={{ padding: "2px 8px" }} onClick={() => setViewLog(l)}>
                      <Icon name="eye" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && logs.length > 0 && (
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

      <Modal open={!!viewLog} onClose={() => setViewLog(null)} title="Notification Log" width="600px">
        {viewLog && (
          <div style={{ display: "grid", gap: 14 }}>
            {([
              ["User ID", String(viewLog.userId)], ["Template", viewLog.templateName],
              ["Type", viewLog.type], ["Status", viewLog.status],
              ["Subject", viewLog.subject || "—"], ["Sent At", fmtDate(viewLog.createdDate)],
              ["Read At", fmtDate(viewLog.readAt)],
            ] as [string, string][]).map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
            {viewLog.errorMessage && (
              <div>
                <div style={{ fontSize: 13, color: "var(--error)", marginBottom: 4 }}>Error</div>
                <pre style={{ background: "var(--bg-subtle)", borderRadius: 6, padding: 10, fontSize: 12, margin: 0, whiteSpace: "pre-wrap" }}>{viewLog.errorMessage}</pre>
              </div>
            )}
            <div>
              <div style={{ fontSize: 13, color: "var(--text-tertiary)", marginBottom: 8 }}>Body</div>
              <div style={{ background: "var(--bg-subtle)", borderRadius: 6, padding: 12, fontSize: 13, maxHeight: 300, overflowY: "auto" }}
                dangerouslySetInnerHTML={{ __html: viewLog.body }} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Send Tab
// ─────────────────────────────────────────────────────────────────────────────

const RESERVED_VAR_PLACEHOLDERS: Record<string, string> = {
  resetLink: "(password reset link — generated automatically)",
  verifyLink: "(email verification link — generated automatically)",
  setPasswordLink: "(set-password link — generated automatically)",
  userEmail: "(recipient's email — filled automatically)",
};

type SendMode = "template" | "custom";

function SendTab() {
  const { toast } = useToast();
  const [mode, setMode] = useState<SendMode>("template");
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<DropdownRes[]>([]);
  const [selectedId, setSelectedId] = useState<number | "">("");
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplateRes | null>(null);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [channels, setChannels] = useState<NotificationChannel[]>([]);
  const [varValues, setVarValues] = useState<Record<string, string>>({});

  const [customSubject, setCustomSubject] = useState("");
  const [customEmailBody, setCustomEmailBody] = useState("");
  const [customInAppBody, setCustomInAppBody] = useState("");

  const [userTypeFilter, setUserTypeFilter] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | "">("");
  const [selectedUserLabel, setSelectedUserLabel] = useState("");

  const [target, setTarget] = useState<BroadcastTarget>("SINGLE_USER");
  const [events, setEvents] = useState<EventReportRow[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | "">("");

  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string | null>(null);
  const [emailPreviewLoading, setEmailPreviewLoading] = useState(false);
  const previewDebounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    notificationTemplateApi.getDropdown().then((res) => setTemplates(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (target !== "EVENT_STAFF" || events.length > 0) return;
    reportApi.getEventsReport().then((res) => setEvents(res.data || [])).catch(() => {});
  }, [target, events.length]);

  const fetchUsersPage = useCallback(async (page: number, search: string) => {
    const res = await adminApi.getUsersDropdown({ userType: userTypeFilter || undefined, searchValue: search, page, size: 20 });
    const data = res.data as unknown;
    // Tolerate an older backend build that returned a flat array instead of a paginated wrapper.
    if (Array.isArray(data)) {
      return { items: data.map((u: DropdownRes) => ({ id: u.id, label: u.name })), hasMore: false };
    }
    const paged = data as PaginatedRes<DropdownRes>;
    return { items: (paged.content || []).map((u) => ({ id: u.id, label: u.name })), hasMore: page < (paged.totalPages || 1) };
  }, [userTypeFilter]);

  function switchMode(next: SendMode) {
    setMode(next);
    setChannels([]);
  }

  async function handleSelectTemplate(idStr: string) {
    const id = idStr ? Number(idStr) : "";
    setSelectedId(id);
    setSelectedTemplate(null);
    setChannels([]);
    setVarValues({});
    if (!id) return;
    setTemplateLoading(true);
    try {
      const res = await notificationTemplateApi.getById(id);
      setSelectedTemplate(res.data);
      const vars = parseVariables(res.data.variables).filter((v) => !RESERVED_NOTIFICATION_VARIABLES.includes(v as typeof RESERVED_NOTIFICATION_VARIABLES[number]));
      setVarValues(Object.fromEntries(vars.map((v) => [v, ""])));
      const available: NotificationChannel[] = [];
      if (res.data.emailBody) available.push("EMAIL");
      if (res.data.inAppBody) available.push("IN_APP");
      setChannels(available);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load template", "error");
    } finally {
      setTemplateLoading(false);
    }
  }

  // Custom mode: prune a selected channel if its content is cleared (no auto-select on type).
  useEffect(() => {
    if (mode !== "custom") return;
    setChannels((prev) => prev.filter((c) =>
      (c === "EMAIL" && customEmailBody.trim()) || (c === "IN_APP" && customInAppBody.trim())));
  }, [customEmailBody, customInAppBody, mode]);

  function toggleChannel(c: NotificationChannel) {
    setChannels((prev) => prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]);
  }

  function resetForm() {
    setSelectedUserId(""); setSelectedUserLabel("");
    setSelectedId(""); setSelectedTemplate(null); setVarValues({});
    setCustomSubject(""); setCustomEmailBody(""); setCustomInAppBody("");
    setChannels([]); setEmailPreviewHtml(null);
  }

  const recipientReady = target === "SINGLE_USER" ? !!selectedUserId
    : target === "EVENT_STAFF" ? !!selectedEventId
    : true; // ALL_CUSTOMERS needs no extra selection

  async function handleSend() {
    if (!recipientReady) { toast(target === "EVENT_STAFF" ? "Select an event" : "A recipient is required", "error"); return; }
    if (channels.length === 0) { toast("Select at least one channel", "error"); return; }
    if (mode === "template" && !selectedTemplate) { toast("A template is required", "error"); return; }
    if (mode === "custom" && !customEmailBody.trim() && !customInAppBody.trim()) {
      toast("Write at least an email or in-app message", "error"); return;
    }
    setLoading(true);
    try {
      const targeting = target === "SINGLE_USER"
        ? { target: "SINGLE_USER" as const, userId: Number(selectedUserId) }
        : target === "EVENT_STAFF"
        ? { target: "EVENT_STAFF" as const, eventId: Number(selectedEventId) }
        : { target: "ALL_CUSTOMERS" as const };
      const res = await notificationAdminApi.send(mode === "template" ? {
        ...targeting,
        templateName: selectedTemplate!.name as NotificationTemplateName,
        channels,
        variables: varValues,
      } : {
        ...targeting,
        channels,
        customEmailSubject: customSubject || undefined,
        customEmailBody: customEmailBody || undefined,
        customInAppBody: customInAppBody || undefined,
      });
      const count = res.data ?? 0;
      toast(target === "SINGLE_USER" ? "Notification sent" : `Notification sent to ${count} recipient${count === 1 ? "" : "s"}`, "success");
      resetForm();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setLoading(false); }
  }

  const variableNames = parseVariables(selectedTemplate?.variables);
  const editableVariableNames = variableNames.filter((v) => !RESERVED_NOTIFICATION_VARIABLES.includes(v as typeof RESERVED_NOTIFICATION_VARIABLES[number]));
  const canSelectEmail = mode === "template" ? !!selectedTemplate?.emailBody : !!customEmailBody.trim();
  const canSelectInApp = mode === "template" ? !!selectedTemplate?.inAppBody : !!customInAppBody.trim();

  const recipientFirstName = selectedUserLabel ? selectedUserLabel.replace(/\s*\(@.*\)$/, "") : "{{userName}}";

  // Preview substitution: known/derivable values shown for real, reserved system values shown as placeholders.
  const previewValues: Record<string, string> = { ...varValues, userName: recipientFirstName };
  for (const v of variableNames) {
    if (v !== "userName" && RESERVED_VAR_PLACEHOLDERS[v]) previewValues[v] = RESERVED_VAR_PLACEHOLDERS[v];
  }

  const previewEmailSubject = mode === "template" ? selectedTemplate?.emailSubject : customSubject;
  const previewEmailBody = mode === "template" ? selectedTemplate?.emailBody : customEmailBody;
  const previewInAppBody = mode === "template" ? selectedTemplate?.inAppBody : customInAppBody;
  const hasContentToPreview = mode === "template" ? !!selectedTemplate : !!(customEmailBody.trim() || customInAppBody.trim());

  // Refresh styled email preview whenever the email body or variable values change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const rendered = previewEmailBody ? renderPreview(previewEmailBody, previewValues) : "";
    if (!rendered.trim()) { setEmailPreviewHtml(null); return; }
    if (previewDebounce.current) clearTimeout(previewDebounce.current);
    previewDebounce.current = setTimeout(() => {
      setEmailPreviewLoading(true);
      notificationTemplateApi.previewEmail(rendered)
        .then((res) => setEmailPreviewHtml(res.data))
        .catch(() => setEmailPreviewHtml(null))
        .finally(() => setEmailPreviewLoading(false));
    }, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewEmailBody, JSON.stringify(previewValues)]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, alignItems: "start" }}>
      <div className="card">
        <div className="card__header"><h2 className="card__title">Send Manual Notification</h2></div>
        <div className="card__body">
          <div className="form-group">
            <label>Message Source</label>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className={`btn btn--sm ${mode === "template" ? "btn--primary" : "btn--outline"}`} onClick={() => switchMode("template")}>
                Use Template
              </button>
              <button type="button" className={`btn btn--sm ${mode === "custom" ? "btn--primary" : "btn--outline"}`} onClick={() => switchMode("custom")}>
                Custom Message
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Send To</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className={`btn btn--sm ${target === "SINGLE_USER" ? "btn--primary" : "btn--outline"}`} onClick={() => setTarget("SINGLE_USER")}>
                Single User
              </button>
              <button type="button" className={`btn btn--sm ${target === "ALL_CUSTOMERS" ? "btn--primary" : "btn--outline"}`} onClick={() => setTarget("ALL_CUSTOMERS")}>
                All Customers
              </button>
              <button type="button" className={`btn btn--sm ${target === "EVENT_STAFF" ? "btn--primary" : "btn--outline"}`} onClick={() => setTarget("EVENT_STAFF")}>
                Event Staff
              </button>
            </div>
          </div>

          {target === "SINGLE_USER" && (
            <>
              <div className="form-group">
                <label>Filter by User Type</label>
                <select className="form-select" value={userTypeFilter} onChange={(e) => { setUserTypeFilter(e.target.value); setSelectedUserId(""); }}>
                  <option value="">All Types</option>
                  {USER_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Recipient <span style={{ color: "var(--error)" }}>*</span></label>
                <SearchableSelect
                  key={userTypeFilter}
                  value={selectedUserId}
                  onChange={(id, opt) => { setSelectedUserId(id); setSelectedUserLabel(opt.label); }}
                  fetchPage={fetchUsersPage}
                  placeholder="Search and select a user…"
                />
              </div>
            </>
          )}

          {target === "EVENT_STAFF" && (
            <div className="form-group">
              <label>Event <span style={{ color: "var(--error)" }}>*</span></label>
              <select className="form-select" value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value ? Number(e.target.value) : "")}>
                <option value="">Select an event…</option>
                {events.map((ev) => <option key={ev.eventId} value={ev.eventId}>{ev.title}</option>)}
              </select>
              <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 6 }}>
                Sent to every active staff member (volunteers, gate keepers, event managers) assigned to this event.
              </p>
            </div>
          )}

          {target === "ALL_CUSTOMERS" && (
            <p style={{ fontSize: 13, color: "var(--text-secondary)", background: "var(--bg-subtle)", padding: "10px 12px", borderRadius: 6 }}>
              This will be sent to every active customer account on the platform.
            </p>
          )}

          {mode === "template" ? (
            <>
              <div className="form-group">
                <label>Template <span style={{ color: "var(--error)" }}>*</span></label>
                <select className="form-select" value={selectedId} onChange={(e) => handleSelectTemplate(e.target.value)}>
                  <option value="">Select a template…</option>
                  {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>

              {templateLoading && <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>Loading template…</p>}

              {editableVariableNames.length > 0 && (
                <div className="form-group">
                  <label>Variables</label>
                  <div style={{ display: "grid", gap: 8 }}>
                    {editableVariableNames.map((v) => (
                      <input key={v} className="form-input" placeholder={v} value={varValues[v] || ""}
                        onChange={(e) => setVarValues({ ...varValues, [v]: e.target.value })} />
                    ))}
                  </div>
                </div>
              )}
              {selectedTemplate && variableNames.length > editableVariableNames.length && (
                <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: -8 }}>
                  Some variables for this template (name, links) are filled in automatically by the system.
                </p>
              )}
            </>
          ) : (
            <>
              <div className="form-group">
                <label>Email Subject</label>
                <input className="form-input" value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="Subject line (used if Email is selected)" />
              </div>
              <div className="form-group">
                <label>Email Body</label>
                <textarea className="form-input" rows={5} value={customEmailBody} onChange={(e) => setCustomEmailBody(e.target.value)}
                  placeholder={"Hi {{userName}}, ..."} />
              </div>
              <div className="form-group">
                <label>In-App Body</label>
                <textarea className="form-input" rows={3} value={customInAppBody} onChange={(e) => setCustomInAppBody(e.target.value)}
                  placeholder={"Short message shown in the notification bell."} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: -8 }}>
                <code style={{ fontSize: 11 }}>{"{{userName}}"}</code> is filled in automatically for the selected recipient.
              </p>
            </>
          )}

          {(mode === "custom" || selectedTemplate) && (
            <div className="form-group">
              <label>Channels <span style={{ color: "var(--error)" }}>*</span></label>
              <div style={{ display: "flex", gap: 16 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                  <input type="checkbox" disabled={!canSelectEmail} checked={channels.includes("EMAIL")} onChange={() => toggleChannel("EMAIL")} />
                  Email {!canSelectEmail && <span style={{ color: "var(--text-tertiary)", fontSize: 12 }}>(no content)</span>}
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                  <input type="checkbox" disabled={!canSelectInApp} checked={channels.includes("IN_APP")} onChange={() => toggleChannel("IN_APP")} />
                  In-App {!canSelectInApp && <span style={{ color: "var(--text-tertiary)", fontSize: 12 }}>(no content)</span>}
                </label>
              </div>
            </div>
          )}

          <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`}
            disabled={loading || !recipientReady || channels.length === 0 || (mode === "template" ? !selectedTemplate : !(customEmailBody.trim() || customInAppBody.trim()))}
            onClick={handleSend} style={{ marginTop: 8 }}>
            <Icon name="send" size={16} /> Send Notification
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card__header"><h2 className="card__title">Preview</h2></div>
        <div className="card__body">
          {!hasContentToPreview ? (
            <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
              {mode === "template" ? "Select a template to preview it." : "Start typing a custom message to preview it."}
            </p>
          ) : (
            <div style={{ display: "grid", gap: 20 }}>
              {previewEmailBody && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-tertiary)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Email Preview</div>
                  {previewEmailSubject && (
                    <div style={{ padding: "8px 12px", background: "var(--bg-subtle)", borderRadius: "6px 6px 0 0", border: "1px solid var(--border)", borderBottom: "none", fontSize: 13, fontWeight: 600 }}>
                      {renderPreview(previewEmailSubject, previewValues)}
                    </div>
                  )}
                  {emailPreviewLoading ? (
                    <div className="skeleton" style={{ height: 320, borderRadius: previewEmailSubject ? "0 0 6px 6px" : 6 }} />
                  ) : emailPreviewHtml ? (
                    <iframe
                      srcDoc={emailPreviewHtml}
                      title="Email preview"
                      style={{
                        width: "100%", height: 380, border: "1px solid var(--border)", background: "#fff",
                        borderRadius: previewEmailSubject ? "0 0 6px 6px" : 6,
                      }}
                    />
                  ) : (
                    <div style={{ padding: 16, textAlign: "center", color: "var(--text-tertiary)", fontSize: 13, border: "1px solid var(--border)", borderRadius: 6 }}>
                      Generating preview…
                    </div>
                  )}
                </div>
              )}
              {previewInAppBody && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-tertiary)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>In-App Preview</div>
                  <div style={{ border: "1px solid var(--border)", borderRadius: 6, padding: 12, fontSize: 13, background: "var(--bg-subtle)" }}
                    dangerouslySetInnerHTML={{ __html: renderPreview(previewInAppBody, previewValues) }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
