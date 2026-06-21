"use client";

import { useState, useEffect, useCallback, useRef, type ChangeEvent } from "react";
import { venueApi, masterDataApi, storageApi } from "@/lib/api";
import type { VenueReq, VenueRes, PaginatedRes, MasterDataRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

function emptyForm(): VenueReq {
  return {
    name: "", description: "", addressLine1: "", addressLine2: "", city: "", state: "", country: "",
    postalCode: "", venueTypeId: 0, contactPhone: "", contactEmail: "", websiteUrl: "",
  };
}

export default function VenuesPage() {
  const { toast } = useToast();
  const [venues, setVenues] = useState<VenueRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [venueTypes, setVenueTypes] = useState<MasterDataRes[]>([]);

  const [formModal, setFormModal] = useState<VenueRes | "new" | null>(null);
  const [deleteModal, setDeleteModal] = useState<VenueRes | null>(null);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpenMenu(null); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  useEffect(() => {
    masterDataApi.getVenueTypes().then((res) => setVenueTypes(res.data)).catch(() => {});
  }, []);

  const fetchVenues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await venueApi.getMyVenues({ searchValue: search, page, size: pageSize });
      const data = res.data as PaginatedRes<VenueRes>;
      setVenues(data.content || []);
      setTotalPages(data.totalPages || 1);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load venues", "error");
    } finally { setLoading(false); }
  }, [search, page, pageSize, toast]);

  useEffect(() => { fetchVenues(); }, [fetchVenues]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>();
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handleDelete() {
    if (!deleteModal) return;
    try {
      await venueApi.delete(deleteModal.id);
      toast(`${deleteModal.name} deleted`, "success");
      setDeleteModal(null); fetchVenues();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">My Venues</h1>
          <p className="page__subtitle">Manage venues you can use when creating events</p>
        </div>
        <div className="page__actions">
          <button className="btn btn--primary" onClick={() => setFormModal("new")}>
            <Icon name="plus" size={18} /> Add Venue
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: "14px 16px" }}>
          <div className="toolbar">
            <div className="search-bar">
              <div className="search-bar__icon"><Icon name="search" size={18} /></div>
              <input type="text" className="form-input" placeholder="Search venues by name or city…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
            </div>
            <div className="toolbar__right">
              <button className="btn btn--outline btn--sm" onClick={fetchVenues}><Icon name="refresh" size={16} /> Refresh</button>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Venue</th><th>Location</th><th>Type</th><th>Capacity</th><th>Status</th><th style={{ width: 60 }}></th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : venues.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><Icon name="map-pin" size={40} className="empty-state__icon" /><p className="empty-state__text">No venues yet</p><p className="empty-state__hint">Add a venue to use it when creating events</p></div></td></tr>
              ) : venues.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{v.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{v.addressLine1}</div>
                  </td>
                  <td style={{ fontSize: 13 }}>{v.city}{v.state ? `, ${v.state}` : ""}, {v.country}</td>
                  <td style={{ fontSize: 13 }}>{v.venueTypeName || "—"}</td>
                  <td style={{ fontSize: 13 }}>{v.totalCapacity ?? "—"}</td>
                  <td><span className={`badge ${v.active ? "badge--active" : "badge--inactive"}`}>{v.active ? "Active" : "Inactive"}</span></td>
                  <td className="actions-cell" ref={openMenu === v.id ? menuRef : null}>
                    <button className="actions-trigger" onClick={() => setOpenMenu(openMenu === v.id ? null : v.id)}>
                      <Icon name="more-vertical" size={18} />
                    </button>
                    {openMenu === v.id && (
                      <div className="actions-menu">
                        <button className="actions-menu__item" onClick={() => { setFormModal(v); setOpenMenu(null); }}><Icon name="edit" size={15} /> Edit</button>
                        <div className="actions-menu__divider" />
                        <button className="actions-menu__item actions-menu__item--danger" onClick={() => { setDeleteModal(v); setOpenMenu(null); }}><Icon name="trash" size={15} /> Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && venues.length > 0 && (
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

      <VenueFormModal
        open={formModal !== null}
        venue={formModal === "new" ? null : formModal}
        venueTypes={venueTypes}
        onClose={() => setFormModal(null)}
        onSuccess={() => { setFormModal(null); fetchVenues(); }}
      />

      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete Venue">
        <div className="confirm-dialog__message">Are you sure you want to delete <strong>{deleteModal?.name}</strong>?</div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteModal(null)}>Cancel</button>
          <button className="btn btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}

function VenueFormModal({ open, venue, venueTypes, onClose, onSuccess }: {
  open: boolean; venue: VenueRes | null; venueTypes: MasterDataRes[]; onClose: () => void; onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<VenueReq>(emptyForm());
  const [loading, setLoading] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (venue) {
      setForm({
        id: venue.id, name: venue.name, description: venue.description || "", addressLine1: venue.addressLine1,
        addressLine2: venue.addressLine2 || "", city: venue.city, state: venue.state || "", country: venue.country,
        postalCode: venue.postalCode || "", latitude: venue.latitude ?? undefined, longitude: venue.longitude ?? undefined,
        totalCapacity: venue.totalCapacity ?? undefined, venueTypeId: venue.venueTypeId || 0,
        contactPhone: venue.contactPhone || "", contactEmail: venue.contactEmail || "", websiteUrl: venue.websiteUrl || "",
        coverImageId: venue.coverImageId ?? undefined, mapImageId: venue.mapImageId ?? undefined,
      });
    } else {
      setForm(emptyForm());
    }
    setCoverFile(null);
  }, [venue, open]);

  function handleCoverChange(e: ChangeEvent<HTMLInputElement>) {
    setCoverFile(e.target.files?.[0] ?? null);
  }

  async function submit() {
    if (!form.name.trim() || !form.addressLine1.trim() || !form.city.trim() || !form.country.trim() || !form.venueTypeId) {
      toast("Name, address, city, country, and venue type are required", "error");
      return;
    }
    setLoading(true);
    try {
      let coverImageId = form.coverImageId;
      if (coverFile) {
        setUploading(true);
        const uploadRes = await storageApi.uploadImage(coverFile);
        coverImageId = uploadRes.data[0].id;
        setUploading(false);
      }
      await venueApi.save({ ...form, coverImageId });
      toast(`Venue ${venue ? "updated" : "created"}`, "success");
      onSuccess();
    } catch (err) {
      setUploading(false);
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setLoading(false); }
  }

  const submitting = loading || uploading;

  return (
    <Modal open={open} onClose={onClose} title={venue ? "Edit Venue" : "Add Venue"} width="620px">
      <div className="form-group"><label>Venue Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></div>
      <div className="form-group"><label>Description</label><textarea className="form-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ resize: "vertical" }} /></div>

      <div className="form-group"><label>Address Line 1</label><input className="form-input" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} /></div>
      <div className="form-group"><label>Address Line 2 <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} /></div>

      <div className="form-row">
        <div className="form-group"><label>City</label><input className="form-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
        <div className="form-group"><label>State <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Country</label><input className="form-input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
        <div className="form-group"><label>Postal Code <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} /></div>
      </div>

      <div className="form-row">
        <div className="form-group"><label>Venue Type</label>
          <select className="form-select" value={form.venueTypeId} onChange={(e) => setForm({ ...form, venueTypeId: Number(e.target.value) })}>
            <option value={0} disabled>Select a type…</option>
            {venueTypes.map((vt) => <option key={vt.id} value={vt.id}>{vt.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Total Capacity <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <input type="number" className="form-input" value={form.totalCapacity ?? ""} onChange={(e) => setForm({ ...form, totalCapacity: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group"><label>Contact Phone <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
        <div className="form-group"><label>Contact Email <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input type="email" className="form-input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
      </div>
      <div className="form-group"><label>Website <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label><input className="form-input" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} /></div>

      <div className="form-group">
        <label>Cover Image <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
        {coverFile ? (
          <div className="file-upload-selected">
            <Icon name="image" size={15} />
            <span className="file-upload-selected__name">{coverFile.name}</span>
            <button type="button" className="file-upload-selected__remove" onClick={() => { setCoverFile(null); if (coverInputRef.current) coverInputRef.current.value = ""; }}>
              <Icon name="x" size={13} />
            </button>
          </div>
        ) : form.coverImageId ? (
          <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>Existing cover image set (upload a new file to replace it)</div>
        ) : (
          <label className="file-upload-label" htmlFor="venue-cover-upload" style={{ padding: "12px 16px" }}>
            <Icon name="upload" size={16} />
            <span style={{ fontSize: 13 }}>Click to upload cover image</span>
            <input id="venue-cover-upload" ref={coverInputRef} type="file" className="file-upload-input" accept="image/*" onChange={handleCoverChange} />
          </label>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${submitting ? "btn--loading" : ""}`} disabled={submitting} onClick={submit}>
          {uploading ? "Uploading…" : venue ? "Save" : "Create"}
        </button>
      </div>
    </Modal>
  );
}
