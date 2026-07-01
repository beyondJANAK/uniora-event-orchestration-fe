"use client";

import { useState, useEffect, useCallback } from "react";
import { eventFaqApi } from "@/lib/api";
import type { EventFaqReq, EventFaqRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

export default function FaqsTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [faqs, setFaqs] = useState<EventFaqRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [formModal, setFormModal] = useState<EventFaqRes | "new" | null>(null);

  const fetchFaqs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventFaqApi.list(eventId);
      setFaqs(res.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load FAQs", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchFaqs(); }, [fetchFaqs]);

  async function handleDelete(f: EventFaqRes) {
    if (!window.confirm("Remove this FAQ?")) return;
    try {
      await eventFaqApi.delete(eventId, f.id);
      toast("FAQ removed", "success");
      fetchFaqs();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>Answer common questions attendees may have.</p>
          <button className="btn btn--primary btn--sm" onClick={() => setFormModal("new")}><Icon name="plus" size={16} /> Add FAQ</button>
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 100 }} />
        ) : faqs.length === 0 ? (
          <div className="empty-state"><Icon name="help-circle" size={40} className="empty-state__icon" /><p className="empty-state__text">No FAQs yet</p></div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {faqs.map((f) => (
              <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "12px 16px", gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{f.question}</div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>{f.answer}</div>
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                  <button className="btn btn--outline btn--sm" onClick={() => setFormModal(f)}><Icon name="edit" size={14} /></button>
                  <button className="btn btn--outline btn--sm" style={{ color: "var(--error)" }} onClick={() => handleDelete(f)}><Icon name="trash" size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <FaqFormModal
        open={formModal !== null}
        faq={formModal === "new" ? null : formModal}
        onClose={() => setFormModal(null)}
        onSubmit={(data) => eventFaqApi.save(eventId, data)}
        onSuccess={() => { setFormModal(null); fetchFaqs(); }}
      />
    </div>
  );
}

function FaqFormModal({ open, faq, onClose, onSubmit, onSuccess }: {
  open: boolean; faq: EventFaqRes | null; onClose: () => void;
  onSubmit: (data: EventFaqReq) => Promise<unknown>; onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<EventFaqReq>({ question: "", answer: "", displayOrder: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (faq) setForm({ id: faq.id, question: faq.question, answer: faq.answer, displayOrder: faq.displayOrder });
    else setForm({ question: "", answer: "", displayOrder: 0 });
  }, [faq, open]);

  async function submit() {
    if (!form.question.trim() || !form.answer.trim()) { toast("Question and answer are required", "error"); return; }
    setLoading(true);
    try {
      await onSubmit(form);
      toast(`FAQ ${faq ? "updated" : "added"}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={faq ? "Edit FAQ" : "Add FAQ"}>
      <div className="form-group"><label>Question</label><input className="form-input" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} autoFocus /></div>
      <div className="form-group"><label>Answer</label><textarea className="form-input" rows={3} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} style={{ resize: "vertical" }} /></div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>{faq ? "Save" : "Add"}</button>
      </div>
    </Modal>
  );
}
