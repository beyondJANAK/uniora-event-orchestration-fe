"use client";

import { useState, useEffect, useCallback, type ChangeEvent } from "react";
import { eventScheduleApi, storageApi } from "@/lib/api";
import type { EventScheduleReq, EventScheduleRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

function emptyForm(): EventScheduleReq {
  return { title: "", description: "", sessionDate: "", startTime: "", endTime: "", locationDetail: "", speakerName: "", speakerTitle: "", displayOrder: 0 };
}

export default function ScheduleTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [sessions, setSessions] = useState<EventScheduleRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [formModal, setFormModal] = useState<EventScheduleRes | "new" | null>(null);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventScheduleApi.list(eventId);
      setSessions(res.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load schedule", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  async function handleDelete(s: EventScheduleRes) {
    if (!window.confirm(`Remove "${s.title}" from the schedule?`)) return;
    try {
      await eventScheduleApi.delete(eventId, s.id);
      toast("Session removed", "success");
      fetchSessions();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>Add sessions for multi-session events (talks, workshops, performances).</p>
          <button className="btn btn--primary btn--sm" onClick={() => setFormModal("new")}><Icon name="plus" size={16} /> Add Session</button>
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 100 }} />
        ) : sessions.length === 0 ? (
          <div className="empty-state"><Icon name="clock" size={40} className="empty-state__icon" /><p className="empty-state__text">No sessions yet</p></div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {sessions.map((s) => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "12px 16px" }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{s.title}</div>
                  <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2 }}>
                    {s.sessionDate} · {s.startTime}–{s.endTime} {s.locationDetail ? `· ${s.locationDetail}` : ""}
                  </div>
                  {s.speakerName && <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>{s.speakerName}{s.speakerTitle ? `, ${s.speakerTitle}` : ""}</div>}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="btn btn--outline btn--sm" onClick={() => setFormModal(s)}><Icon name="edit" size={14} /></button>
                  <button className="btn btn--outline btn--sm" style={{ color: "var(--error)" }} onClick={() => handleDelete(s)}><Icon name="trash" size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ScheduleFormModal
        open={formModal !== null}
        session={formModal === "new" ? null : formModal}
        onClose={() => setFormModal(null)}
        onSubmit={(data) => eventScheduleApi.save(eventId, data)}
        onSuccess={() => { setFormModal(null); fetchSessions(); }}
      />
    </div>
  );
}

function ScheduleFormModal({ open, session, onClose, onSubmit, onSuccess }: {
  open: boolean; session: EventScheduleRes | null; onClose: () => void;
  onSubmit: (data: EventScheduleReq) => Promise<unknown>; onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<EventScheduleReq>(emptyForm());
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (session) {
      setForm({
        id: session.id, title: session.title, description: session.description || "", sessionDate: session.sessionDate,
        startTime: session.startTime, endTime: session.endTime, locationDetail: session.locationDetail || "",
        speakerName: session.speakerName || "", speakerTitle: session.speakerTitle || "",
        speakerImageId: session.speakerImageId || undefined, displayOrder: session.displayOrder,
      });
    } else {
      setForm(emptyForm());
    }
  }, [session, open]);

  async function handleSpeakerImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await storageApi.uploadImage(file);
      setForm((f) => ({ ...f, speakerImageId: res.data[0].id }));
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to upload image", "error"); }
    finally { setUploading(false); }
  }

  async function submit() {
    if (!form.title.trim() || !form.sessionDate || !form.startTime || !form.endTime) {
      toast("Title, date, and times are required", "error");
      return;
    }
    setLoading(true);
    try {
      await onSubmit(form);
      toast(`Session ${session ? "updated" : "added"}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={session ? "Edit Session" : "Add Session"} width="520px">
      <div className="form-group"><label>Title</label><input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></div>
      <div className="form-group"><label>Description <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
        <textarea className="form-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ resize: "vertical" }} />
      </div>
      <div className="form-row">
        <div className="form-group"><label>Date</label><input type="date" className="form-input" value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} /></div>
        <div className="form-group"><label>Location <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <input className="form-input" placeholder="Main Stage, Room 101…" value={form.locationDetail} onChange={(e) => setForm({ ...form, locationDetail: e.target.value })} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Start Time</label><input type="time" className="form-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
        <div className="form-group"><label>End Time</label><input type="time" className="form-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Speaker Name <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <input className="form-input" value={form.speakerName} onChange={(e) => setForm({ ...form, speakerName: e.target.value })} />
        </div>
        <div className="form-group"><label>Speaker Title <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <input className="form-input" value={form.speakerTitle} onChange={(e) => setForm({ ...form, speakerTitle: e.target.value })} />
        </div>
      </div>
      <div className="form-group">
        <label>Speaker Photo <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
        <input type="file" accept="image/*" className="form-input" onChange={handleSpeakerImage} disabled={uploading} />
        {form.speakerImageId && <p style={{ fontSize: 12, color: "var(--success)", marginTop: 4 }}>Photo uploaded</p>}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading || uploading} onClick={submit}>{session ? "Save" : "Add"}</button>
      </div>
    </Modal>
  );
}
