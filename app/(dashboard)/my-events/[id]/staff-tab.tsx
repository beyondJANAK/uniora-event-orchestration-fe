"use client";

import { useState, useEffect, useCallback } from "react";
import { eventStaffApi } from "@/lib/api";
import type { EventStaffReq, EventStaffRes, SearchStaffUserRes, EventRoleType } from "@/lib/types";
import { EVENT_ROLES } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

function statusBadge(s: string) {
  if (s === "ACTIVE" || s === "ACCEPTED") return "badge badge--active";
  if (s === "DECLINED" || s === "EXPIRED" || s === "REMOVED" || s === "CANCELLED") return "badge badge--rejected";
  return "badge badge--pending";
}

function toDatetimeLocal(v: string | null) {
  return v ? v.slice(0, 16) : "";
}

export default function StaffTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [staff, setStaff] = useState<EventStaffRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [addOpen, setAddOpen] = useState(false);
  const [removeModal, setRemoveModal] = useState<EventStaffRes | null>(null);
  const [editModal, setEditModal] = useState<EventStaffRes | null>(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventStaffApi.list(eventId, roleFilter || undefined);
      setStaff(res.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load staff", "error"); }
    finally { setLoading(false); }
  }, [eventId, roleFilter, toast]);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  async function handleResend(s: EventStaffRes) {
    try {
      await eventStaffApi.resend(eventId, s.id);
      toast(`Invitation resent to ${s.fullName}`, "success");
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <select className="form-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ width: 200 }}>
            <option value="">All roles</option>
            {EVENT_ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
          </select>
          <button className="btn btn--primary btn--sm" onClick={() => setAddOpen(true)}><Icon name="user-plus" size={16} /> Add Staff</button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Contact</th><th>Role</th><th>Can Scan</th><th>Status</th><th style={{ width: 110 }}></th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 3 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : staff.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="user-plus" size={40} className="empty-state__icon" /><p className="empty-state__text">No staff assigned yet</p></div></td></tr>
              ) : staff.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500, fontSize: 14 }}>{s.fullName}</td>
                  <td>
                    <div style={{ fontSize: 13 }}>{s.email}</div>
                    {s.phone && <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{s.phone}</div>}
                  </td>
                  <td style={{ fontSize: 13 }}>{s.eventRole.replace(/_/g, " ")}</td>
                  <td>
                    {s.canScanTickets
                      ? <span className="badge badge--active" style={{ fontSize: 11 }}>Yes</span>
                      : <span className="badge badge--inactive" style={{ fontSize: 11 }}>No</span>}
                  </td>
                  <td><span className={statusBadge(s.status)}>{s.status}</span></td>
                  <td style={{ display: "flex", gap: 6 }}>
                    {s.status === "INVITED" && (
                      <button className="btn btn--outline btn--sm" onClick={() => handleResend(s)} title="Resend invitation"><Icon name="send" size={14} /></button>
                    )}
                    {s.status !== "REMOVED" && s.status !== "CANCELLED" && (
                      <button className="btn btn--outline btn--sm" onClick={() => setEditModal(s)} title="Edit role / duties / dates"><Icon name="edit" size={14} /></button>
                    )}
                    {s.status !== "REMOVED" && (
                      <button className="btn btn--outline btn--sm" style={{ color: "var(--error)" }} onClick={() => setRemoveModal(s)} title="Remove"><Icon name="trash" size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AddStaffModal eventId={eventId} open={addOpen} onClose={() => setAddOpen(false)} onSuccess={() => { setAddOpen(false); fetchStaff(); }} />
      <RemoveStaffModal eventId={eventId} staff={removeModal} onClose={() => setRemoveModal(null)} onSuccess={() => { setRemoveModal(null); fetchStaff(); }} />
      <EditStaffModal eventId={eventId} staff={editModal} onClose={() => setEditModal(null)} onSuccess={() => { setEditModal(null); fetchStaff(); }} />
    </div>
  );
}

function AddStaffModal({ eventId, open, onClose, onSuccess }: { eventId: number; open: boolean; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [step, setStep] = useState<"search" | "form">("search");
  const [searchValue, setSearchValue] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchStaffUserRes | null>(null);
  const [form, setForm] = useState<EventStaffReq>({ email: "", phone: "", fullName: "", eventRole: "VOLUNTEER", assignmentNote: "", canScanTickets: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) { setStep("search"); setSearchValue(""); setSearchResult(null); setForm({ email: "", phone: "", fullName: "", eventRole: "VOLUNTEER", assignmentNote: "", canScanTickets: false }); }
  }, [open]);

  async function handleSearch() {
    if (!searchValue.trim()) { toast("Enter an email or phone number to search", "error"); return; }
    setSearching(true);
    try {
      const res = await eventStaffApi.searchUser(eventId, { searchValue: searchValue.trim() });
      setSearchResult(res.data);
      setForm((f) => ({
        ...f,
        email: res.data.found ? (res.data.email || searchValue.trim()) : searchValue.trim(),
        phone: res.data.phone || f.phone,
        fullName: res.data.fullName || f.fullName,
      }));
      setStep("form");
    } catch (err) { toast(err instanceof Error ? err.message : "Search failed", "error"); }
    finally { setSearching(false); }
  }

  async function submit() {
    if (!form.email.trim() || !form.fullName.trim()) { toast("Email and full name are required", "error"); return; }
    setLoading(true);
    try {
      await eventStaffApi.add(eventId, form);
      toast(`${form.fullName} invited as ${form.eventRole.replace(/_/g, " ")}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Staff" width="520px">
      {step === "search" ? (
        <div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
            Search for an existing person by email or phone. If they don&apos;t have an account, you can still invite them by entering their details manually.
          </p>
          <div className="form-group">
            <label>Email or Phone</label>
            <input className="form-input" value={searchValue} onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }} autoFocus />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button className="btn btn--outline" onClick={onClose}>Cancel</button>
            <button className={`btn btn--primary ${searching ? "btn--loading" : ""}`} disabled={searching || !searchValue.trim()} onClick={handleSearch}>Search</button>
          </div>
        </div>
      ) : (
        <div>
          {searchResult?.found ? (
            <div style={{ fontSize: 13, color: "var(--success)", background: "var(--success-light)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16 }}>
              Found existing account: <strong>{searchResult.fullName}</strong>
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "var(--text-secondary)", background: "var(--bg-subtle)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16 }}>
              No account found — they&apos;ll be invited by email without needing to sign up.
            </div>
          )}
          {searchResult && searchResult.conflicts.length > 0 && (
            <div style={{ fontSize: 13, color: "var(--warning)", background: "var(--warning-light)", padding: "10px 14px", borderRadius: "var(--radius-sm)", marginBottom: 16 }}>
              <strong>Schedule conflict:</strong> already assigned to {searchResult.conflicts.map((c) => `${c.eventTitle} (${c.startDate}–${c.endDate})`).join(", ")}
            </div>
          )}

          <div className="form-group"><label>Full Name</label><input className="form-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} disabled={!!searchResult?.found} /></div>
          <div className="form-row">
            <div className="form-group"><label>Email</label><input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={!!searchResult?.found} /></div>
            <div className="form-group"><label>Phone <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} disabled={!!searchResult?.found} /></div>
          </div>
          <div className="form-group">
            <label>Role</label>
            <select className="form-select" value={form.eventRole} onChange={(e) => setForm({ ...form, eventRole: e.target.value as EventRoleType, canScanTickets: e.target.value === "GATE_KEEPER" ? true : form.canScanTickets })}>
              {EVENT_ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
            </select>
          </div>
          {form.eventRole === "VOLUNTEER" && (
            <div className="form-group">
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontWeight: 400 }}>
                <input type="checkbox" checked={!!form.canScanTickets} onChange={(e) => setForm({ ...form, canScanTickets: e.target.checked })} style={{ width: 16, height: 16, cursor: "pointer" }} />
                Allow ticket scanning
                <span style={{ color: "var(--text-tertiary)", fontSize: 12 }}>Can also act as a gate keeper</span>
              </label>
            </div>
          )}
          <div className="form-group"><label>Note <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
            <textarea className="form-input" rows={2} value={form.assignmentNote} onChange={(e) => setForm({ ...form, assignmentNote: e.target.value })} style={{ resize: "vertical" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button className="btn btn--outline" onClick={() => setStep("search")}>Back</button>
            <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>Send Invitation</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function RemoveStaffModal({ eventId, staff, onClose, onSuccess }: { eventId: number; staff: EventStaffRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (!staff) setReason(""); }, [staff]);

  async function submit() {
    if (!staff || !reason.trim()) { toast("A reason is required", "error"); return; }
    setLoading(true);
    try {
      await eventStaffApi.remove(eventId, staff.id, { reason });
      toast(`${staff.fullName} removed`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={!!staff} onClose={onClose} title="Remove Staff">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>Remove <strong>{staff?.fullName}</strong> from this event?</p>
      <div className="form-group">
        <label>Reason</label>
        <textarea className="form-input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} style={{ resize: "vertical" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--danger ${loading ? "btn--loading" : ""}`} disabled={loading || !reason.trim()} onClick={submit}>Remove</button>
      </div>
    </Modal>
  );
}

function EditStaffModal({ eventId, staff, onClose, onSuccess }: { eventId: number; staff: EventStaffRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [eventRole, setEventRole] = useState<EventRoleType>("VOLUNTEER");
  const [assignmentNote, setAssignmentNote] = useState("");
  const [canScanTickets, setCanScanTickets] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);

  useEffect(() => {
    if (staff) {
      setEventRole(staff.eventRole);
      setAssignmentNote(staff.assignmentNote || "");
      setCanScanTickets(staff.canScanTickets);
    }
  }, [staff]);

  async function submit() {
    if (!staff) return;
    setLoading(true);
    try {
      await eventStaffApi.updateRole(eventId, staff.id, { eventRole, assignmentNote });
      toast(`${staff.fullName} updated`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  async function handleToggleScan() {
    if (!staff) return;
    setScanLoading(true);
    try {
      const res = await eventStaffApi.toggleScanPermission(eventId, staff.id);
      setCanScanTickets(res.data as boolean);
      toast(`Ticket scanning ${res.data ? "enabled" : "disabled"} for ${staff.fullName}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setScanLoading(false); }
  }

  return (
    <Modal open={!!staff} onClose={onClose} title="Edit Staff Assignment">
      <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>
        Update role and duties for <strong>{staff?.fullName}</strong>. Access dates follow the event&apos;s own schedule automatically.
      </p>
      <div className="form-group">
        <label>Role</label>
        <select className="form-select" value={eventRole} onChange={(e) => setEventRole(e.target.value as EventRoleType)}>
          {EVENT_ROLES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Note <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
        <textarea className="form-input" rows={2} value={assignmentNote} onChange={(e) => setAssignmentNote(e.target.value)} style={{ resize: "vertical" }} />
      </div>
      {staff?.eventRole === "VOLUNTEER" && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500 }}>Ticket scanning</div>
            <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>
              {canScanTickets ? "This volunteer can scan tickets at entry" : "This volunteer cannot scan tickets"}
            </div>
          </div>
          <button
            className={`btn btn--sm ${canScanTickets ? "btn--danger" : "btn--success"} ${scanLoading ? "btn--loading" : ""}`}
            disabled={scanLoading}
            onClick={handleToggleScan}>
            {canScanTickets ? "Disable" : "Enable"}
          </button>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>Save</button>
      </div>
    </Modal>
  );
}
