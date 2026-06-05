"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminApi, authApi } from "@/lib/api";
import type { UserRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

const USER_TYPES = ["CUSTOMER", "ORGANIZER"];

function typeBadge(t: string) {
  const l = t?.toLowerCase();
  if (l === "admin") return "badge badge--admin";
  if (l === "organizer") return "badge badge--organizer";
  if (l === "customer") return "badge badge--customer";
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
  const [total, setTotal] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewUser, setViewUser] = useState<UserRes | null>(null);
  const [roleModal, setRoleModal] = useState<UserRes | null>(null);
  const [resetPwModal, setResetPwModal] = useState<UserRes | null>(null);
  const [deleteModal, setDeleteModal] = useState<UserRes | null>(null);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers({ searchValue: search, page, size: pageSize });
      if (Array.isArray(res.data)) {
        setUsers(res.data); setTotal(res.data.length);
      } else if (res.data && "records" in res.data) {
        setUsers(res.data.records); setTotal(res.data.total);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load users", "error");
    } finally { setLoading(false); }
  }, [search, page, pageSize, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const searchTimer = useRef<NodeJS.Timeout>();
  function handleSearch(v: string) {
    setSearch(v); setPage(1);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {}, 300);
  }

  async function handleToggleStatus(u: UserRes) {
    try {
      await adminApi.toggleStatus(u.id, u.status !== 1);
      toast(u.status === 1 ? `${u.fullName} deactivated` : `${u.fullName} activated`, "success");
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

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Users</h1>
          <p className="page__subtitle">Manage all customer and organizer accounts</p>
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
              <input type="text" className="form-input"
                placeholder="Search by name, email, or username…"
                value={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchUsers}>
                <Icon name="refresh" size={16} /> Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr>
              <th>User</th><th>Email</th><th>Type</th><th>Status</th>
              <th>Verification</th><th>Joined</th><th style={{ width: 60 }}></th>
            </tr></thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>
                  ))}</tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={7}>
                  <div className="empty-state">
                    <Icon name="users" size={40} className="empty-state__icon" />
                    <p className="empty-state__text">No users found</p>
                    <p className="empty-state__hint">{search ? "Try a different search" : "No users yet"}</p>
                  </div>
                </td></tr>
              ) : users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        width: 34, height: 34, borderRadius: "50%", background: "var(--bg-muted)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 13, fontWeight: 600, color: "var(--text-secondary)", flexShrink: 0,
                      }}>
                        {u.fullName?.charAt(0) || "?"}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14 }}>{u.fullName}</div>
                        <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>@{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{u.email}</td>
                  <td><span className={typeBadge(u.userType)}>{u.userType || u.role}</span></td>
                  <td>
                    <span className={u.status === 1 ? "badge badge--active" : "badge badge--inactive"}>
                      {u.status === 1 ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    {u.userType?.toUpperCase() === "ORGANIZER" && u.verificationStatus ? (
                      <span className={`badge badge--${u.verificationStatus.toLowerCase()}`}>
                        {u.verificationStatus}
                      </span>
                    ) : (
                      <span style={{ color: "var(--text-tertiary)", fontSize: 13 }}>—</span>
                    )}
                  </td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fmtDate(u.createdDate)}</td>
                  <td className="actions-cell" ref={openMenu === u.id ? menuRef : null}>
                    <button className="actions-trigger" onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)}>
                      <Icon name="more-vertical" size={18} />
                    </button>
                    {openMenu === u.id && (
                      <div className="actions-menu">
                        <button className="actions-menu__item" onClick={() => { setViewUser(u); setOpenMenu(null); }}>
                          <Icon name="eye" size={15} /> View Details
                        </button>
                        <button className="actions-menu__item" onClick={() => { setRoleModal(u); setOpenMenu(null); }}>
                          <Icon name="shield" size={15} /> Change Type
                        </button>
                        <button className="actions-menu__item" onClick={() => handleToggleStatus(u)}>
                          <Icon name={u.status === 1 ? "eye-off" : "check"} size={15} />
                          {u.status === 1 ? "Deactivate" : "Activate"}
                        </button>
                        <button className="actions-menu__item" onClick={() => { setResetPwModal(u); setOpenMenu(null); }}>
                          <Icon name="lock" size={15} /> Reset Password
                        </button>
                        <div className="actions-menu__divider" />
                        <button className="actions-menu__item actions-menu__item--danger"
                          onClick={() => { setDeleteModal(u); setOpenMenu(null); }}>
                          <Icon name="trash" size={15} /> Delete
                        </button>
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
            <span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span>
            <div className="pagination__controls">
              <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <Icon name="chevron-left" size={16} />
              </button>
              <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
              <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <Icon name="chevron-right" size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create User */}
      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)}
        onSuccess={() => { setCreateOpen(false); fetchUsers(); }} />

      {/* View User */}
      <Modal open={!!viewUser} onClose={() => setViewUser(null)} title="User Details" width="520px">
        {viewUser && <UserDetails user={viewUser} />}
      </Modal>

      {/* Change Type */}
      <ChangeTypeModal user={roleModal} onClose={() => setRoleModal(null)}
        onSuccess={() => { setRoleModal(null); fetchUsers(); }} />

      {/* Reset Password */}
      <ResetPwModal user={resetPwModal} onClose={() => setResetPwModal(null)}
        onSuccess={() => { setResetPwModal(null); fetchUsers(); }} />

      {/* Delete */}
      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete User">
        <div className="confirm-dialog__message">
          Are you sure you want to delete <strong>{deleteModal?.fullName}</strong> (@{deleteModal?.username})?
          This cannot be undone.
        </div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteModal(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}

// ── Sub-components ──

function UserDetails({ user: u }: { user: UserRes }) {
  const rows = [
    ["Full Name", u.fullName], ["Username", u.username], ["Email", u.email],
    ["Phone", u.phoneNumber || "—"], ["User Type", u.userType || "—"],
    ["Role", u.role || "—"], ["Status", u.status === 1 ? "Active" : "Inactive"],
    ["Email Verified", u.emailVerified ? "Yes" : "No"],
    ["Verification", u.verificationStatus || "N/A"],
    ["Joined", fmtDate(u.createdDate)],
  ];
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {rows.map(([l, v]) => (
        <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
          <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
          <span style={{ fontWeight: 500 }}>{v}</span>
        </div>
      ))}
      {u.verificationDocumentUrl && (
        <a href={u.verificationDocumentUrl} target="_blank" rel="noopener noreferrer"
          className="btn btn--outline btn--sm" style={{ marginTop: 8 }}>
          <Icon name="file-text" size={16} /> View Document
        </a>
      )}
    </div>
  );
}

function CreateUserModal({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "", fullName: "", phoneNumber: "", userType: "CUSTOMER" });

  function reset() { setForm({ username: "", email: "", password: "", fullName: "", phoneNumber: "", userType: "CUSTOMER" }); }

  async function submit() {
    setLoading(true);
    try {
      await authApi.register(form);
      toast("User created", "success"); reset(); onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create New User" width="520px">
      <div className="form-group">
        <label>Full Name</label>
        <input className="form-input" placeholder="John Doe" value={form.fullName}
          onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Username</label>
          <input className="form-input" placeholder="johndoe" value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input className="form-input" type="email" placeholder="john@example.com"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Password</label>
          <input className="form-input" type="password" placeholder="Min 8 characters"
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Phone</label>
          <input className="form-input" placeholder="+977 9800000000" value={form.phoneNumber}
            onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
        </div>
      </div>
      <div className="form-group">
        <label>User Type</label>
        <select className="form-select" value={form.userType}
          onChange={(e) => setForm({ ...form, userType: e.target.value })}>
          {USER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`}
          disabled={loading || !form.username || !form.email || !form.password || !form.fullName}
          onClick={submit}>Create User</button>
      </div>
    </Modal>
  );
}

function ChangeTypeModal({ user, onClose, onSuccess }: { user: UserRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (user) setRole(user.userType || user.role || "CUSTOMER"); }, [user]);

  async function submit() {
    if (!user) return;
    setLoading(true);
    try {
      await adminApi.changeRole(user.id, role);
      toast(`Type updated to ${role}`, "success"); onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={!!user} onClose={onClose} title="Change User Type">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 20 }}>
        Changing type for <strong>{user?.fullName}</strong> (@{user?.username})
      </p>
      <div className="form-group">
        <label>New Type</label>
        <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
          {USER_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`}
          disabled={loading || role === (user?.userType || user?.role)} onClick={submit}>Update</button>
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
    if (!user) return;
    if (pw.length < 8) { toast("Min 8 characters", "error"); return; }
    setLoading(true);
    try {
      await adminApi.resetPassword(user.id, pw);
      toast("Password reset", "success"); setPw(""); onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={!!user} onClose={onClose} title="Reset Password">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 20 }}>
        Set a new password for <strong>{user?.fullName}</strong>
      </p>
      <div className="form-group">
        <label>New Password</label>
        <input className="form-input" type="password" placeholder="Min 8 characters"
          value={pw} onChange={(e) => setPw(e.target.value)} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`}
          disabled={loading || pw.length < 8} onClick={submit}>Reset Password</button>
      </div>
    </Modal>
  );
}
