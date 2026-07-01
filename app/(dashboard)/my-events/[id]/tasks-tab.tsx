"use client";

import { useState, useEffect, useCallback } from "react";
import { volunteerTaskApi, eventStaffApi } from "@/lib/api";
import type { VolunteerTaskRes, VolunteerTaskReq, EventStaffRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

function statusBadge(s: string) {
  if (s === "COMPLETED") return "badge badge--active";
  if (s === "IN_PROGRESS") return "badge badge--customer";
  return "badge badge--default";
}

function fmtDateTime(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

const EMPTY_FORM: VolunteerTaskReq = { title: "", description: "", dueAt: null, assignedToStaffId: null };

export default function TasksTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<VolunteerTaskRes[]>([]);
  const [volunteers, setVolunteers] = useState<EventStaffRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editTask, setEditTask] = useState<VolunteerTaskRes | null>(null);
  const [form, setForm] = useState<VolunteerTaskReq>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await volunteerTaskApi.list(eventId);
      setTasks(res.data || []);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load tasks", "error");
    } finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => {
    fetchTasks();
    eventStaffApi.list(eventId).then((res) => {
      const vols = (res.data || []).filter((s) => s.eventRole === "VOLUNTEER" && s.status === "ACCEPTED");
      setVolunteers(vols);
    }).catch(() => {});
  }, [eventId, fetchTasks]);

  function openAdd() { setForm(EMPTY_FORM); setAddOpen(true); }
  function openEdit(t: VolunteerTaskRes) {
    setForm({
      title: t.title,
      description: t.description || "",
      dueAt: t.dueAt ? t.dueAt.slice(0, 16) : null,
      assignedToStaffId: t.assignedToStaffId,
    });
    setEditTask(t);
  }

  async function handleSave() {
    if (!form.title.trim()) { toast("Title is required", "error"); return; }
    setSaving(true);
    try {
      const payload: VolunteerTaskReq = {
        ...form,
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null,
      };
      if (editTask) {
        await volunteerTaskApi.update(eventId, editTask.id, payload);
        toast("Task updated", "success");
        setEditTask(null);
      } else {
        await volunteerTaskApi.create(eventId, payload);
        toast("Task created", "success");
        setAddOpen(false);
      }
      fetchTasks();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setSaving(false); }
  }

  async function handleDelete(taskId: number) {
    if (!window.confirm("Delete this task?")) return;
    setDeleting(taskId);
    try {
      await volunteerTaskApi.remove(eventId, taskId);
      toast("Task deleted", "success");
      fetchTasks();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setDeleting(null); }
  }

  return (
    <div className="card">
      <div className="card__header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 className="card__title">Volunteer Tasks</h2>
        <button className="btn btn--primary btn--sm" onClick={openAdd}><Icon name="plus" size={15} /> Add Task</button>
      </div>
      <div className="card__body" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: 16 }}>{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 48, marginBottom: 8 }} />)}</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state" style={{ padding: "40px 0" }}>
            <Icon name="users" size={36} className="empty-state__icon" />
            <p className="empty-state__text">No tasks yet. Add tasks and assign them to volunteers.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Title</th><th>Assigned To</th><th>Due</th><th>Status</th><th style={{ width: 80 }}></th></tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{t.title}</div>
                      {t.description && <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2 }}>{t.description}</div>}
                    </td>
                    <td style={{ fontSize: 13 }}>{t.assignedToName || <span style={{ color: "var(--text-tertiary)" }}>Unassigned</span>}</td>
                    <td style={{ fontSize: 13, whiteSpace: "nowrap" }}>{fmtDateTime(t.dueAt)}</td>
                    <td><span className={statusBadge(t.status)}>{t.status.replace("_", " ")}</span></td>
                    <td>
                      <div className="td--actions">
                        <button className="btn btn--outline btn--sm" onClick={() => openEdit(t)} title="Edit"><Icon name="edit" size={14} /></button>
                        <button className="btn btn--outline btn--sm" style={{ color: "var(--error)" }} disabled={deleting === t.id} onClick={() => handleDelete(t.id)} title="Delete"><Icon name="trash" size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TaskFormModal
        open={addOpen || !!editTask}
        editing={!!editTask}
        form={form}
        setForm={setForm}
        volunteers={volunteers}
        saving={saving}
        onSave={handleSave}
        onClose={() => { setAddOpen(false); setEditTask(null); }}
      />
    </div>
  );
}

function TaskFormModal({ open, editing, form, setForm, volunteers, saving, onSave, onClose }: {
  open: boolean;
  editing: boolean;
  form: VolunteerTaskReq;
  setForm: (f: VolunteerTaskReq) => void;
  volunteers: EventStaffRes[];
  saving: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit Task" : "Add Task"}>
      <div className="form-group">
        <label>Title <span style={{ color: "var(--error)" }}>*</span></label>
        <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Task title" />
      </div>
      <div className="form-group">
        <label>Description</label>
        <textarea className="form-input" rows={3} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe what needs to be done…" style={{ resize: "vertical" }} />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Due At</label>
          <input type="datetime-local" className="form-input" value={form.dueAt || ""} onChange={(e) => setForm({ ...form, dueAt: e.target.value || null })} />
        </div>
        <div className="form-group">
          <label>Assign To</label>
          <select className="form-select" value={form.assignedToStaffId ?? ""} onChange={(e) => setForm({ ...form, assignedToStaffId: e.target.value ? Number(e.target.value) : null })}>
            <option value="">— Unassigned —</option>
            {volunteers.map((v) => <option key={v.staffIdentityId} value={v.staffIdentityId}>{v.fullName} ({v.email})</option>)}
          </select>
          {volunteers.length === 0 && <p style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>No accepted volunteers yet. Add volunteers in the Staff tab first.</p>}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${saving ? "btn--loading" : ""}`} disabled={saving || !form.title.trim()} onClick={onSave}>
          {editing ? "Save Changes" : "Create Task"}
        </button>
      </div>
    </Modal>
  );
}
