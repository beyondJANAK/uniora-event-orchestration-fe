"use client";

import { useEffect, useState } from "react";
import { discountCodeApi, eventApi } from "@/lib/api";
import type { DiscountCodeRes, CreateDiscountCodeReq, DiscountCodeType, EventListRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

export default function DiscountCodesPage() {
  const { toast } = useToast();
  const [codes, setCodes] = useState<DiscountCodeRes[]>([]);
  const [myEvents, setMyEvents] = useState<EventListRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CreateDiscountCodeReq>({
    code: "", type: "PERCENTAGE", value: 10,
  });

  useEffect(() => {
    discountCodeApi.listMyCodes().then((r) => setCodes(r.data)).catch(() => {}).finally(() => setLoading(false));
    eventApi.getMyEvents({ page: 1, size: 100 }).then((r) => setMyEvents(r.data.content)).catch(() => {});
  }, []);

  async function handleCreate() {
    if (!form.code.trim()) { toast("Code is required", "error"); return; }
    setSaving(true);
    try {
      const res = await discountCodeApi.create({ ...form, code: form.code.trim().toUpperCase(), eventId: form.eventId || undefined });
      setCodes((prev) => [res.data, ...prev]);
      setCreateOpen(false);
      setForm({ code: "", type: "PERCENTAGE", value: 10 });
      toast("Discount code created", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create code", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Delete this discount code?")) return;
    try {
      await discountCodeApi.delete(id);
      setCodes((prev) => prev.filter((c) => c.id !== id));
      toast("Code deleted", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete code", "error");
    }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Discount Codes</h1>
          <p className="page__subtitle">Create promo codes for your events</p>
        </div>
        <button className="btn btn--primary" onClick={() => setCreateOpen(true)}>
          <Icon name="plus" size={16} /> New Code
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Event</th>
                <th>Uses</th>
                <th>Valid</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 8 }).map((__, j) => <td key={j}><div className="skeleton" style={{ height: 16 }} /></td>)}</tr>
                ))
              ) : codes.length === 0 ? (
                <tr><td colSpan={8}>
                  <div className="empty-state"><Icon name="tag" size={36} className="empty-state__icon" /><p className="empty-state__text">No discount codes yet</p></div>
                </td></tr>
              ) : codes.map((c) => (
                <tr key={c.id}>
                  <td><code style={{ fontFamily: "monospace", fontWeight: 700 }}>{c.code}</code></td>
                  <td>{c.type === "PERCENTAGE" ? "%" : "Fixed"}</td>
                  <td>{c.type === "PERCENTAGE" ? `${c.value}%` : `NPR ${c.value}`}</td>
                  <td style={{ fontSize: 13 }}>{c.eventTitle || <span style={{ color: "var(--text-secondary)" }}>All events</span>}</td>
                  <td>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                  <td style={{ fontSize: 12 }}>
                    {c.validFrom && <span>{c.validFrom}</span>}
                    {c.validFrom && c.validTo && " – "}
                    {c.validTo && <span>{c.validTo}</span>}
                    {!c.validFrom && !c.validTo && <span style={{ color: "var(--text-secondary)" }}>Always</span>}
                  </td>
                  <td><span className={`badge ${c.active ? "badge--active" : "badge--inactive"}`}>{c.active ? "Active" : "Inactive"}</span></td>
                  <td>
                    <button className="btn btn--outline btn--sm" style={{ color: "var(--error)", borderColor: "var(--error)" }} onClick={() => handleDelete(c.id)}>
                      <Icon name="trash" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Discount Code">
        <div className="form-group">
          <label>Code</label>
          <input className="form-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. SAVE20" />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Type</label>
            <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as DiscountCodeType })}>
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed Amount (NPR)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Value</label>
            <input className="form-input" type="number" min={1} max={form.type === "PERCENTAGE" ? 100 : undefined}
              value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
          </div>
        </div>
        <div className="form-group">
          <label>Event (optional — leave blank to apply to all your events)</label>
          <select className="form-select" value={form.eventId || ""} onChange={(e) => setForm({ ...form, eventId: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">All my events</option>
            {myEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Max uses (optional)</label>
            <input className="form-input" type="number" min={1} placeholder="Unlimited"
              value={form.maxUses || ""} onChange={(e) => setForm({ ...form, maxUses: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Valid From</label>
            <input className="form-input" type="date" value={form.validFrom || ""} onChange={(e) => setForm({ ...form, validFrom: e.target.value || undefined })} />
          </div>
          <div className="form-group">
            <label>Valid To</label>
            <input className="form-input" type="date" value={form.validTo || ""} onChange={(e) => setForm({ ...form, validTo: e.target.value || undefined })} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="btn btn--outline" onClick={() => setCreateOpen(false)}>Cancel</button>
          <button className={`btn btn--primary ${saving ? "btn--loading" : ""}`} disabled={saving} onClick={handleCreate}>Create Code</button>
        </div>
      </Modal>
    </div>
  );
}
