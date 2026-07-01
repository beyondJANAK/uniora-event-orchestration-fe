"use client";

import { useState, useEffect } from "react";
import { eventApi, masterDataApi, venueApi } from "@/lib/api";
import type { EventRes, EventReq, MasterDataRes, VenueRes, CurrencyRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";
import RichTextEditor from "@/components/rich-text-editor";

function fmtDateTime(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function OverviewTab({ event, onUpdated }: { event: EventRes; onUpdated: () => void }) {
  const [editOpen, setEditOpen] = useState(false);
  const isDraft = event.status === "DRAFT";
  const withinOneDay = (() => {
    const start = new Date(`${event.startDate}T${event.startTime}`);
    return !isDraft && Date.now() + 24 * 60 * 60 * 1000 > start.getTime();
  })();

  const rows: [string, string][] = [
    ["Type", event.eventTypeName || "—"],
    ["Category", event.categoryName || "—"],
    ["Venue", event.venueName || "Not assigned"],
    ["Start", `${event.startDate} ${event.startTime}`],
    ["End", `${event.endDate} ${event.endTime}`],
    ["Timezone", event.timezone || "—"],
    ["Registration Opens", fmtDateTime(event.registrationOpensAt)],
    ["Registration Closes", fmtDateTime(event.registrationClosesAt)],
    ["Max Capacity", event.maxCapacity?.toString() || "Unlimited"],
    ["Total Booked", event.totalBooked.toString()],
    ["Total Checked In", event.totalCheckedIn.toString()],
    ["Currency", event.currencyCode || "—"],
    ["Free Event", event.free ? "Yes" : "No"],
    ["Publicly Listed", event.public ? "Yes" : "No"],
    ["Contact Email", event.contactEmail || "—"],
    ["Contact Phone", event.contactPhone || "—"],
    ["Website", event.websiteUrl || "—"],
  ];

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          {withinOneDay ? (
            <span style={{ fontSize: 12, color: "var(--text-tertiary)", padding: "5px 10px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}>
              Editing locked — event starts within 24 hours
            </span>
          ) : <span />}
          <button className="btn btn--outline btn--sm" onClick={() => setEditOpen(true)} disabled={withinOneDay}>
            <Icon name="edit" size={14} /> Edit Details
          </button>
        </div>

        {event.shortDescription && <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 16 }}>{event.shortDescription}</p>}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
          {rows.map(([l, v]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, gap: 12, borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
              <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
              <span style={{ fontWeight: 500, textAlign: "right" }}>{v}</span>
            </div>
          ))}
        </div>

        {event.tags.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>Tags</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {event.tags.map((t) => <span key={t} className="badge badge--default">{t}</span>)}
            </div>
          </div>
        )}

        {event.description && (
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>Description</div>
            <div className="rte-content" style={{ fontSize: 14, lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: event.description }} />
          </div>
        )}

        {event.cancellationReason && (
          <div style={{ marginTop: 16, fontSize: 13, color: "var(--error)", background: "var(--error-light)", padding: "10px 14px", borderRadius: "var(--radius-sm)" }}>
            <strong>Cancellation reason:</strong> {event.cancellationReason}
          </div>
        )}
      </div>

      <EditEventModal open={editOpen} event={event} onClose={() => setEditOpen(false)} onSuccess={() => { setEditOpen(false); onUpdated(); }} />
    </div>
  );
}

function EditEventModal({ open, event, onClose, onSuccess }: { open: boolean; event: EventRes; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState<EventReq>(toReq(event));
  const [tagsInput, setTagsInput] = useState(event.tags.join(", "));
  const [loading, setLoading] = useState(false);

  const [eventTypes, setEventTypes] = useState<MasterDataRes[]>([]);
  const [categories, setCategories] = useState<MasterDataRes[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyRes[]>([]);
  const [venues, setVenues] = useState<VenueRes[]>([]);

  useEffect(() => {
    if (!open) return;
    setForm(toReq(event));
    setTagsInput(event.tags.join(", "));
    masterDataApi.getEventTypes().then((r) => setEventTypes(r.data)).catch(() => {});
    masterDataApi.getEventCategories().then((r) => setCategories(r.data)).catch(() => {});
    masterDataApi.getCurrencies().then((r) => setCurrencies(r.data)).catch(() => {});
    venueApi.getMyVenues({ page: 1, size: 100 }).then((r) => setVenues(r.data.content || [])).catch(() => {});
  }, [open, event]);

  function toReq(e: EventRes): EventReq {
    return {
      id: e.id, title: e.title, shortDescription: e.shortDescription || "", description: e.description || "",
      eventTypeId: e.eventTypeId, categoryId: e.categoryId, venueId: e.venueId || undefined,
      startDate: e.startDate, endDate: e.endDate, startTime: e.startTime, endTime: e.endTime, timezone: e.timezone || "",
      maxCapacity: e.maxCapacity || undefined, coverImageId: e.coverImageId || undefined, free: e.free, public: e.public,
      registrationOpensAt: e.registrationOpensAt || "", registrationClosesAt: e.registrationClosesAt || "",
      cancellationPolicy: e.cancellationPolicy || "", termsAndConditions: e.termsAndConditions || "",
      contactEmail: e.contactEmail || "", contactPhone: e.contactPhone || "", websiteUrl: e.websiteUrl || "",
      currencyId: e.currencyId || undefined, tags: e.tags,
    };
  }

  async function submit() {
    if (!form.title.trim() || !form.eventTypeId || !form.categoryId || !form.startDate || !form.endDate || !form.startTime || !form.endTime) {
      toast("Title, event type, category, and dates/times are required", "error");
      return;
    }
    setLoading(true);
    try {
      const tags = tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
      await eventApi.save({
        ...form,
        venueId: form.venueId || undefined,
        currencyId: form.currencyId || undefined,
        maxCapacity: form.maxCapacity || undefined,
        registrationOpensAt: form.registrationOpensAt || undefined,
        registrationClosesAt: form.registrationClosesAt || undefined,
        tags,
      });
      toast("Event updated", "success");
      onSuccess();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update event", "error");
    } finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit Event" width="640px">
      <div className="form-group"><label>Title</label><input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div className="form-group"><label>Short Description</label><input className="form-input" maxLength={500} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} /></div>
      <div className="form-group"><label>Full Description</label>
        <RichTextEditor value={form.description || ""} onChange={(html) => setForm({ ...form, description: html })} rows={4} />
      </div>
      <div className="form-row">
        <div className="form-group"><label>Event Type</label>
          <select className="form-select" value={form.eventTypeId} onChange={(e) => setForm({ ...form, eventTypeId: Number(e.target.value) })}>
            {eventTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Category</label>
          <select className="form-select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div className="form-group"><label>Tags</label><input className="form-input" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} /></div>
      <div className="form-row">
        <div className="form-group"><label>Start Date</label><input type="date" className="form-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
        <div className="form-group"><label>End Date</label><input type="date" className="form-input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Start Time</label><input type="time" className="form-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
        <div className="form-group"><label>End Time</label><input type="time" className="form-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
      </div>
      <div className="form-group"><label>Venue</label>
        <select className="form-select" value={form.venueId || 0} onChange={(e) => setForm({ ...form, venueId: Number(e.target.value) || undefined })}>
          <option value={0}>No venue selected</option>
          {venues.map((v) => <option key={v.id} value={v.id}>{v.name} — {v.city}</option>)}
        </select>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Currency</label>
          <select className="form-select" value={form.currencyId || 0} onChange={(e) => setForm({ ...form, currencyId: Number(e.target.value) || undefined })}>
            <option value={0}>None</option>
            {currencies.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Max Capacity</label>
          <input type="number" className="form-input" value={form.maxCapacity ?? ""} onChange={(e) => setForm({ ...form, maxCapacity: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
      </div>
      <div className="form-row">
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 400, fontSize: 14 }}>
          <input type="checkbox" checked={form.free || false} onChange={(e) => setForm({ ...form, free: e.target.checked })} /> Free event
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 400, fontSize: 14 }}>
          <input type="checkbox" checked={form.public ?? true} onChange={(e) => setForm({ ...form, public: e.target.checked })} /> Publicly listed
        </label>
      </div>
      <div className="form-group"><label>Cancellation Policy</label><textarea className="form-input" rows={2} value={form.cancellationPolicy} onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })} style={{ resize: "vertical" }} /></div>
      <div className="form-group"><label>Terms &amp; Conditions</label><textarea className="form-input" rows={2} value={form.termsAndConditions} onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })} style={{ resize: "vertical" }} /></div>
      <div className="form-row">
        <div className="form-group"><label>Contact Email</label><input type="email" className="form-input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
        <div className="form-group"><label>Contact Phone</label><input className="form-input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
      </div>
      <div className="form-group"><label>Website</label><input className="form-input" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} /></div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>Save Changes</button>
      </div>
    </Modal>
  );
}
