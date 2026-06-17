"use client";

import { useState, useEffect, useCallback, useRef, type ChangeEvent } from "react";
import { adminApi, storageApi } from "@/lib/api";
import type { UserRes, PaginatedRes, USER_TYPES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";
import FilePreviewModal from "@/components/file-preview-modal";

const ROLE_OPTIONS: Array<typeof USER_TYPES[number]> = [
  "SUPER_ADMIN", "EVENT_ORGANIZER", "EVENT_MANAGER", "CUSTOMER", "VOLUNTEER", "TICKET_INSPECTOR",
];

function statusBadge(s: string) {
  if (s === "ACTIVE") return "badge badge--active";
  if (s === "INACTIVE") return "badge badge--inactive";
  return "badge badge--inactive";
}

function typeBadge(t: string) {
  if (t === "SUPER_ADMIN") return "badge badge--admin";
  if (t === "EVENT_ORGANIZER") return "badge badge--organizer";
  if (t === "CUSTOMER") return "badge badge--customer";
  return "badge badge--default";
}

function fmtDate(d: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [viewUser, setViewUser] = useState<UserRes | null>(null);
  const [roleModal, setRoleModal] = useState<UserRes | null>(null);
  const [resetPwModal, setResetPwModal] = useState<UserRes | null>(null);
  const [deleteModal, setDeleteModal] = useState<UserRes | null>(null);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenu(null); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({ searchValue: search, page, size: pageSize });
      const data = res.data as PaginatedRes<UserRes>;
      setUsers(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load users", "error");
    } finally { setLoading(false); }
  }, [search, page, pageSize, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handleToggleStatus(u: UserRes) {
    try {
      await adminApi.toggleStatus(u.id);
      toast(`${u.fullName} status toggled`, "success");
      fetchUsers();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    setOpenMenu(null);
  }

  async function handleDelete() {
    if (!deleteModal) return;
    try {
      await adminApi.deleteUser(deleteModal.id);
      toast(`${deleteModal.fullName} deleted`, "success");
      setDeleteModal(null); fetchUsers();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Users</h1>
          <p className="page__subtitle">Manage all system accounts</p>
        </div>
        <div className="page__actions">
          <button className="btn btn--primary" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" size={18} /> Add User
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search by name, email, or username…"
                defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchUsers}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Email</th><th>Type</th><th>Role</th><th>Status</th><th>Joined</th><th style={{ width: 60 }}></th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : users.length === 0 ? (
                <tr><td colSpan={7}><div className="empty-state"><Icon name="users" size={40} className="empty-state__icon" /><p className="empty-state__text">No users found</p></div></td></tr>
              ) : users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--bg-muted)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", flexShrink: 0 }}>
                        {u.fullName?.charAt(0) || "?"}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{u.fullName}</div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>@{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{u.email}</td>
                  <td><span className={typeBadge(u.userType)}>{u.userType?.replace(/_/g, " ")}</span></td>
                  <td style={{ fontSize: 13 }}>{u.role}</td>
                  <td><span className={statusBadge(u.status)}>{u.status}</span></td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(u.createdDate)}</td>
                  <td className="actions-cell" ref={openMenu === u.id ? menuRef : null}>
                    <button className="actions-trigger" onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)}>
                      <Icon name="more-vertical" size={18} />
                    </button>
                    {openMenu === u.id && (
                      <div className="actions-menu">
                        <button className="actions-menu__item" onClick={() => { setViewUser(u); setOpenMenu(null); }}><Icon name="eye" size={15} /> View</button>
                        <button className="actions-menu__item" onClick={() => { setRoleModal(u); setOpenMenu(null); }}><Icon name="shield" size={15} /> Change Role</button>
                        <button className="actions-menu__item" onClick={() => handleToggleStatus(u)}>
                          <Icon name={u.status === "ACTIVE" ? "eye-off" : "check"} size={15} /> {u.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                        <button className="actions-menu__item" onClick={() => { setResetPwModal(u); setOpenMenu(null); }}><Icon name="lock" size={15} /> Reset Password</button>
                        <div className="actions-menu__divider" />
                        <button className="actions-menu__item actions-menu__item--danger" onClick={() => { setDeleteModal(u); setOpenMenu(null); }}><Icon name="trash" size={15} /> Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && users.length > 0 && (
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

      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={() => { setCreateOpen(false); fetchUsers(); }} />
      <Modal open={!!viewUser} onClose={() => setViewUser(null)} title="User Details" width="520px">{viewUser && <UserDetails user={viewUser} />}</Modal>
      <ChangeRoleModal user={roleModal} onClose={() => setRoleModal(null)} onSuccess={() => { setRoleModal(null); fetchUsers(); }} />
      <ResetPwModal user={resetPwModal} onClose={() => setResetPwModal(null)} onSuccess={() => { setResetPwModal(null); fetchUsers(); }} />
      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete User">
        <div className="confirm-dialog__message">Are you sure you want to delete <strong>{deleteModal?.fullName}</strong>? This will soft-delete the account.</div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteModal(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}

function UserDetails({ user: u }: { user: UserRes }) {
  const rows: [string, string][] = [
    ["Full Name", u.fullName], ["Username", u.username], ["Email", u.email],
    ["Phone", u.phoneNumber || "—"], ["User Type", u.userType], ["Role", u.role || "—"],
    ["Status", u.status], ["Email Verified", u.emailVerified ? "Yes" : "No"], ["Joined", fmtDate(u.createdDate)],
  ];
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {rows.map(([l, v]) => (
        <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
          <span style={{ color: "var(--text-tertiary)" }}>{l}</span><span style={{ fontWeight: 500 }}>{v}</span>
        </div>
      ))}
    </div>
  );
}

function CreateUserModal({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ username: "", email: "", fullName: "", phoneNumber: "", userType: "CUSTOMER" });

  function reset() {
    setForm({ username: "", email: "", fullName: "", phoneNumber: "", userType: "CUSTOMER" });
    setDocFile(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setDocFile(e.target.files?.[0] ?? null);
  }

  async function submit() {
    if (form.userType === "EVENT_ORGANIZER" && !docFile) {
      toast("Verification document is required for Event Organizer", "error"); return;
    }
    setLoading(true);
    try {
      let verificationDocumentId: number | undefined;
      if (form.userType === "EVENT_ORGANIZER" && docFile) {
        const uploadRes = await storageApi.uploadVerificationDocument(docFile);
        verificationDocumentId = uploadRes.data[0].id;
      }
      await adminApi.createUser({ ...form, verificationDocumentId });
      toast("User created — they'll receive an email to set their password", "success");
      reset();
      onSuccess();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setLoading(false);
    }
  }

  const isOrganizer = form.userType === "EVENT_ORGANIZER";

  return (
    <Modal open={open} onClose={onClose} title="Create User" width="520px">
      <div className="form-group"><label>Full Name</label><input className="form-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
      <div className="form-row">
        <div className="form-group"><label>Username</label><input className="form-input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
        <div className="form-group"><label>Email</label><input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
      </div>
      <div className="form-group"><label>Phone</label><input className="form-input" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} /></div>
      <div className="form-group"><label>User Type</label>
        <select className="form-select" value={form.userType} onChange={(e) => setForm({ ...form, userType: e.target.value })}>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      {isOrganizer && (
        <div className="form-group">
          <label>Verification Document <span style={{ color: "var(--error)" }}>*</span></label>
          {docFile ? (
            <div className="file-upload-selected" style={{ cursor: "pointer" }} onClick={() => setDocPreviewOpen(true)} title="Click to preview">
              <Icon name="file-text" size={15} />
              <span className="file-upload-selected__name">{docFile.name}</span>
              <button type="button" className="file-upload-selected__remove"
                onClick={(e) => { e.stopPropagation(); setDocFile(null); if (fileRef.current) fileRef.current.value = ""; }}>
                <Icon name="x" size={13} />
              </button>
            </div>
          ) : (
            <label className="file-upload-label" htmlFor="cu-doc-upload" style={{ padding: "12px 16px" }}>
              <Icon name="upload" size={16} />
              <span style={{ fontSize: 13 }}>Click to upload document</span>
              <input id="cu-doc-upload" ref={fileRef} type="file"
                className="file-upload-input" accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange} />
            </label>
          )}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading || !form.username || !form.email || !form.fullName} onClick={submit}>Create</button>
      </div>
      <FilePreviewModal file={docFile} open={docPreviewOpen} onClose={() => setDocPreviewOpen(false)} />
    </Modal>
  );
}

function ChangeRoleModal({ user, onClose, onSuccess }: { user: UserRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [roleCode, setRoleCode] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (user) setRoleCode(user.userType || "CUSTOMER"); }, [user]);

  async function submit() {
    if (!user) return; setLoading(true);
    try { await adminApi.changeRole({ userId: user.id, roleCode }); toast("Role updated", "success"); onSuccess(); }
    catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }
  return (
    <Modal open={!!user} onClose={onClose} title="Change Role">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 20 }}>Changing role for <strong>{user?.fullName}</strong></p>
      <div className="form-group"><label>New Role</label>
        <select className="form-select" value={roleCode} onChange={(e) => setRoleCode(e.target.value)}>
          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>Update</button>
      </div>
    </Modal>
  );
}

function ResetPwModal({ user, onClose, onSuccess }: { user: UserRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (!user) setPw(""); }, [user]);

  async function submit() {
    if (!user || pw.length < 6) { toast("Password too short", "error"); return; }
    setLoading(true);
    try { await adminApi.resetPassword({ userId: user.id, password: pw }); toast("Password reset", "success"); setPw(""); onSuccess(); }
    catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }
  return (
    <Modal open={!!user} onClose={onClose} title="Reset Password">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 20 }}>Set new password for <strong>{user?.fullName}</strong></p>
      <div className="form-group"><label>New Password</label><input className="form-input" type="password" placeholder="Min 6 characters" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading || pw.length < 6} onClick={submit}>Reset</button>
      </div>
    </Modal>
  );
}
