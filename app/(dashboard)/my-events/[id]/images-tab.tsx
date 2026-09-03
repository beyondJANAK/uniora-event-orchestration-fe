"use client";

import { useState, useEffect, useCallback, useRef, type ChangeEvent } from "react";
import { eventImageApi, storageApi } from "@/lib/api";
import type { EventImageRes, ImageTypeType } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

export default function ImagesTab({ eventId }: { eventId: number }) {
  const { toast } = useToast();
  const [images, setImages] = useState<EventImageRes[]>([]);
  const [previews, setPreviews] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingType, setPendingType] = useState<ImageTypeType>("GALLERY");
  const [deleteTarget, setDeleteTarget] = useState<EventImageRes | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventImageApi.list(eventId);
      setImages(res.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load images", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchImages(); }, [fetchImages]);

  useEffect(() => {
    let cancelled = false;
    images.forEach((img) => {
      if (previews[img.storedObjectId]) return;
      storageApi.getDocumentFile(img.storedObjectId).then((r) => {
        if (!cancelled) setPreviews((p) => ({ ...p, [img.storedObjectId]: r.url }));
      }).catch(() => {});
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploadRes = await storageApi.uploadImage(file);
      const storedObjectId = uploadRes.data[0].id;
      await eventImageApi.add(eventId, { images: [{ storedObjectId, imageType: pendingType, displayOrder: images.length }] });
      toast("Image added", "success");
      fetchImages();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to upload", "error"); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventImageApi.delete(eventId, deleteTarget.id);
      toast("Image removed", "success");
      setDeleteTarget(null);
      fetchImages();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setDeleting(false); }
  }

  async function move(index: number, dir: -1 | 1) {
    const newOrder = [...images];
    const target = index + dir;
    if (target < 0 || target >= newOrder.length) return;
    [newOrder[index], newOrder[target]] = [newOrder[target], newOrder[index]];
    setImages(newOrder);
    try {
      await eventImageApi.reorder(eventId, { imageIds: newOrder.map((i) => i.id) });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to reorder", "error");
      fetchImages();
    }
  }

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>A cover image is required to publish your event. Gallery images are optional.</p>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select className="form-select" value={pendingType} onChange={(e) => setPendingType(e.target.value as ImageTypeType)} style={{ width: 130 }}>
              <option value="COVER">Cover</option>
              <option value="GALLERY">Gallery</option>
            </select>
            <label className={`btn btn--primary btn--sm ${uploading ? "btn--loading" : ""}`} style={{ cursor: "pointer", position: "relative" }}>
              <Icon name="upload" size={14} /> {uploading ? "Uploading…" : "Upload Image"}
              <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} disabled={uploading} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }} />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 140 }} />
        ) : images.length === 0 ? (
          <div className="empty-state"><Icon name="image" size={40} className="empty-state__icon" /><p className="empty-state__text">No images yet</p></div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 16 }}>
            {images.map((img, i) => (
              <div key={img.id} style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                <div style={{ height: 120, background: "var(--bg-subtle)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {previews[img.storedObjectId] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previews[img.storedObjectId]} alt={img.caption || "Event image"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <Icon name="image" size={28} />
                  )}
                </div>
                <div style={{ padding: 10 }}>
                  <span className={`badge ${img.imageType === "COVER" ? "badge--active" : "badge--default"}`} style={{ fontSize: 11 }}>{img.imageType}</span>
                  <div style={{ display: "flex", gap: 4, marginTop: 8 }}>
                    <button className="btn btn--outline btn--sm" onClick={() => move(i, -1)} disabled={i === 0} title="Move up"><Icon name="chevron-left" size={12} /></button>
                    <button className="btn btn--outline btn--sm" onClick={() => move(i, 1)} disabled={i === images.length - 1} title="Move down"><Icon name="chevron-right" size={12} /></button>
                    <button className="btn btn--outline btn--sm" style={{ color: "var(--error)", marginLeft: "auto" }} onClick={() => setDeleteTarget(img)} title="Delete"><Icon name="trash" size={12} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Image">
        <div className="confirm-dialog__message">Are you sure you want to remove this image? This cannot be undone.</div>
        <div className="confirm-dialog__actions">
          <button className="btn btn--outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
          <button className={`btn btn--danger ${deleting ? "btn--loading" : ""}`} onClick={confirmDelete} disabled={deleting}>Delete</button>
        </div>
      </Modal>
    </div>
  );
}
