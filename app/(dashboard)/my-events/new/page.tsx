"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { eventApi, masterDataApi, venueApi } from "@/lib/api";
import type { EventReq, MasterDataRes, VenueRes, CurrencyRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import RichTextEditor from "@/components/rich-text-editor";
import Link from "next/link";

function emptyForm(): EventReq {
  return {
    title: "", shortDescription: "", description: "", eventTypeId: 0, categoryId: 0, venueId: undefined,
    startDate: "", endDate: "", startTime: "", endTime: "", timezone: "Asia/Kathmandu",
    maxCapacity: undefined, free: false, public: true,
    registrationOpensAt: "", registrationClosesAt: "", cancellationPolicy: "", termsAndConditions: "",
    contactEmail: "", contactPhone: "", websiteUrl: "", currencyId: undefined, tags: [],
  };
}

export default function NewEventPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<EventReq>(emptyForm());
  const [tagsInput, setTagsInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [eventTypes, setEventTypes] = useState<MasterDataRes[]>([]);
  const [categories, setCategories] = useState<MasterDataRes[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyRes[]>([]);
  const [venues, setVenues] = useState<VenueRes[]>([]);

  useEffect(() => {
    masterDataApi.getEventTypes().then((r) => setEventTypes(r.data)).catch(() => {});
    masterDataApi.getEventCategories().then((r) => setCategories(r.data)).catch(() => {});
    masterDataApi.getCurrencies().then((r) => setCurrencies(r.data)).catch(() => {});
    venueApi.getMyVenues({ page: 1, size: 100 }).then((r) => setVenues(r.data.content || [])).catch(() => {});
  }, []);

  async function submit() {
    if (!form.title.trim() || !form.eventTypeId || !form.categoryId || !form.startDate || !form.endDate || !form.startTime || !form.endTime) {
      toast("Title, event type, category, and dates/times are required", "error");
      return;
    }
    setLoading(true);
    try {
      const tags = tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
      const res = await eventApi.save({
        ...form,
        venueId: form.venueId || undefined,
        currencyId: form.currencyId || undefined,
        maxCapacity: form.maxCapacity || undefined,
        registrationOpensAt: form.registrationOpensAt || undefined,
        registrationClosesAt: form.registrationClosesAt || undefined,
        tags,
      });
      toast("Event created as draft", "success");
      router.push(`/my-events/${res.data}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create event", "error");
    } finally { setLoading(false); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Create Event</h1>
          <p className="page__subtitle">Saved as a draft — add tickets, images, and staff after creating</p>
        </div>
      </div>

      <div className="card"><div className="card__body" style={{ display: "grid", gap: 4 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Basic Information</h3>
        <div className="form-group"><label>Title</label><input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></div>
        <div className="form-group"><label>Short Description <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(for cards/previews)</span></label>
          <input className="form-input" maxLength={500} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
        </div>
        <div className="form-group"><label>Full Description</label>
          <RichTextEditor value={form.description || ""} onChange={(html) => setForm({ ...form, description: html })} placeholder="Describe your event…" />
        </div>
        <div className="form-row">
          <div className="form-group"><label>Event Type</label>
            <select className="form-select" value={form.eventTypeId} onChange={(e) => setForm({ ...form, eventTypeId: Number(e.target.value) })}>
              <option value={0} disabled>Select…</option>
              {eventTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Category</label>
            <select className="form-select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}>
              <option value={0} disabled>Select…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label>Tags <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(comma separated)</span></label>
          <input className="form-input" placeholder="music, outdoor, family-friendly" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} />
        </div>
        <div className="form-row">
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 400, fontSize: 14 }}>
            <input type="checkbox" checked={form.free || false} onChange={(e) => setForm({ ...form, free: e.target.checked })} /> This is a free event
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 400, fontSize: 14 }}>
            <input type="checkbox" checked={form.public ?? true} onChange={(e) => setForm({ ...form, public: e.target.checked })} /> Publicly listed
          </label>
        </div>
      </div></div>

      <div className="card" style={{ marginTop: 20 }}><div className="card__body" style={{ display: "grid", gap: 4 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Date, Time &amp; Venue</h3>
        <div className="form-row">
          <div className="form-group"><label>Start Date</label><input type="date" className="form-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
          <div className="form-group"><label>End Date</label><input type="date" className="form-input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Start Time</label><input type="time" className="form-input" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
          <div className="form-group"><label>End Time</label><input type="time" className="form-input" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>Timezone</label><input className="form-input" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label>Registration Opens <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
            <input type="datetime-local" className="form-input" value={form.registrationOpensAt} onChange={(e) => setForm({ ...form, registrationOpensAt: e.target.value })} />
          </div>
          <div className="form-group"><label>Registration Closes <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
            <input type="datetime-local" className="form-input" value={form.registrationClosesAt} onChange={(e) => setForm({ ...form, registrationClosesAt: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label>Venue <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(can be added later, required to publish)</span></label>
          {venues.length === 0 ? (
            <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
              You have no venues yet. <Link href="/venues" style={{ color: "var(--accent)" }}>Add one</Link> or skip for now.
            </p>
          ) : (
            <select className="form-select" value={form.venueId || 0} onChange={(e) => setForm({ ...form, venueId: Number(e.target.value) || undefined })}>
              <option value={0}>No venue selected</option>
              {venues.map((v) => <option key={v.id} value={v.id}>{v.name} — {v.city}</option>)}
            </select>
          )}
        </div>
        <div className="form-row">
          <div className="form-group"><label>Currency <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
            <select className="form-select" value={form.currencyId || 0} onChange={(e) => setForm({ ...form, currencyId: Number(e.target.value) || undefined })}>
              <option value={0}>None</option>
              {currencies.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Max Capacity <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
            <input type="number" className="form-input" value={form.maxCapacity ?? ""} onChange={(e) => setForm({ ...form, maxCapacity: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
        </div>
      </div></div>

      <div className="card" style={{ marginTop: 20 }}><div className="card__body" style={{ display: "grid", gap: 4 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Policies &amp; Contact</h3>
        <div className="form-group"><label>Cancellation Policy <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <textarea className="form-input" rows={2} value={form.cancellationPolicy} onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })} style={{ resize: "vertical" }} />
        </div>
        <div className="form-group"><label>Terms &amp; Conditions <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <textarea className="form-input" rows={2} value={form.termsAndConditions} onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })} style={{ resize: "vertical" }} />
        </div>
        <div className="form-row">
          <div className="form-group"><label>Contact Email <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input type="email" className="form-input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
          <div className="form-group"><label>Contact Phone <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
        </div>
        <div className="form-group"><label>Website <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} /></div>
      </div></div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
        <button className="btn btn--outline" onClick={() => router.push("/my-events")}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>
          <Icon name="plus" size={16} /> Create Draft Event
        </button>
      </div>
    </div>
  );
}
