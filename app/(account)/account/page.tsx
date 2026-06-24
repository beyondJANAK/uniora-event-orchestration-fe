"use client";
import { useState, useRef, useEffect, type ChangeEvent, type FormEvent } from "react";
import { authApi, storageApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

export default function AccountProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: user?.fullName || "", phoneNumber: "" });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    authApi.getProfile().then((res) => {
      if (cancelled) return;
      setEmail(res.data.email || "");
      setProfileForm({ fullName: res.data.fullName || "", phoneNumber: res.data.phoneNumber || "" });
      if (res.data.profileImageId) {
        storageApi.getDocumentFile(res.data.profileImageId)
          .then((file) => { if (!cancelled) setExistingImageUrl(file.url); })
          .catch(() => { /* fall back to upload prompt */ });
      }
    }).catch((err) => {
      toast(err instanceof Error ? err.message : "Failed to load profile", "error");
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setImageFile(f);
    setImagePreview(f ? URL.createObjectURL(f) : null);
  }

  const currentImageUrl = imagePreview || existingImageUrl;

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    setProfileLoading(true);
    try {
      let profileImageId: number | undefined;
      if (imageFile) {
        const uploadRes = await storageApi.uploadImage(imageFile);
        profileImageId = uploadRes.data[0].id;
      }
      await authApi.updateProfile({
        fullName: profileForm.fullName || undefined,
        phoneNumber: profileForm.phoneNumber || undefined,
        profileImageId,
      });
      toast("Profile updated", "success");
      await refreshProfile();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setProfileLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "grid", gap: 16, maxWidth: 480, marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
            <span style={{ color: "var(--text-tertiary)" }}>Username</span>
            <span style={{ fontWeight: 500 }}>@{user?.username}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
            <span style={{ color: "var(--text-tertiary)" }}>Email</span>
            <span style={{ fontWeight: 500 }}>{email || "—"}</span>
          </div>
        </div>
        <form onSubmit={handleProfileSubmit} style={{ maxWidth: 400 }}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" className="form-input"
              value={profileForm.fullName}
              onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              placeholder="Your full name" />
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input type="tel" className="form-input"
              value={profileForm.phoneNumber}
              onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
              placeholder="Phone number" />
          </div>
          <div className="form-group">
            <label>Profile Picture</label>
            {currentImageUrl ? (
              <div className="file-upload-selected">
                <img src={currentImageUrl} alt="Preview" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover", cursor: "pointer" }}
                  onClick={() => setImagePreviewOpen(true)} title="Click to preview" />
                <span className="file-upload-selected__name" style={{ cursor: "pointer" }} onClick={() => setImagePreviewOpen(true)}>
                  {imageFile?.name || "Current photo"}
                </span>
                <button type="button" className="file-upload-selected__remove"
                  onClick={() => { setImageFile(null); setImagePreview(null); setExistingImageUrl(null); if (fileRef.current) fileRef.current.value = ""; }}>
                  <Icon name="x" size={13} />
                </button>
              </div>
            ) : (
              <label className="file-upload-label" htmlFor="profile-image-upload" style={{ padding: "12px 16px" }}>
                <Icon name="upload" size={16} />
                <span style={{ fontSize: 13 }}>Click to upload a photo</span>
                <input id="profile-image-upload" ref={fileRef} type="file"
                  className="file-upload-input" accept=".jpg,.jpeg,.png"
                  onChange={handleImageChange} />
              </label>
            )}
          </div>
          <button type="submit" className={`btn btn--primary ${profileLoading ? "btn--loading" : ""}`}
            disabled={profileLoading}>
            <Icon name="user" size={16} /> Update Profile
          </button>
        </form>
      </div>
      <Modal open={imagePreviewOpen} onClose={() => setImagePreviewOpen(false)} title="Profile Picture" width="min(92vw, 420px)">
        {currentImageUrl && (
          <img src={currentImageUrl} alt="Profile" style={{ width: "100%", borderRadius: "var(--radius-sm)", display: "block" }} />
        )}
      </Modal>
    </div>
  );
}
