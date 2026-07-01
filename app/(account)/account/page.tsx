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
          .catch(() => {});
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
    <div className="account-profile">
      {/* Avatar section */}
      <div className="account-profile__avatar-section">
        <div className="account-profile__avatar-wrap">
          {currentImageUrl ? (
            <img
              src={currentImageUrl}
              alt="Profile"
              className="account-profile__avatar-img"
              onClick={() => setImagePreviewOpen(true)}
              style={{ cursor: "pointer" }}
            />
          ) : (
            <div className="account-profile__avatar-placeholder">
              {user?.fullName?.charAt(0) || "U"}
            </div>
          )}
          <label htmlFor="profile-pic-input" className="account-profile__avatar-edit" title="Change photo">
            <Icon name="edit" size={14} />
            <input
              id="profile-pic-input"
              ref={fileRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              className="file-upload-input"
              onChange={handleImageChange}
            />
          </label>
        </div>
        <div className="account-profile__avatar-info">
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            JPG or PNG · Max 5MB
          </p>
          {imageFile && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setImageFile(null);
                setImagePreview(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
            >
              <Icon name="x" size={13} /> Remove
            </button>
          )}
        </div>
      </div>

      {/* Info grid */}
      <div className="account-profile__info-grid">
        <div className="account-profile__info-item">
          <span className="account-profile__info-label">Username</span>
          <span className="account-profile__info-value">@{user?.username}</span>
        </div>
        <div className="account-profile__info-item">
          <span className="account-profile__info-label">Email</span>
          <span className="account-profile__info-value">{email || "—"}</span>
        </div>
      </div>

      {/* Edit form */}
      <form onSubmit={handleProfileSubmit} className="account-profile__form">
        <h3 className="account-profile__form-title">Edit Profile</h3>
        <div className="form-row">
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
        </div>
        <button type="submit"
          className={`btn btn--primary ${profileLoading ? "btn--loading" : ""}`}
          disabled={profileLoading}>
          <Icon name="check" size={16} /> Save Changes
        </button>
      </form>

      <Modal open={imagePreviewOpen} onClose={() => setImagePreviewOpen(false)} title="Profile Picture" width="min(92vw, 420px)">
        {currentImageUrl && (
          <img src={currentImageUrl} alt="Profile" style={{ width: "100%", borderRadius: "var(--radius-sm)", display: "block" }} />
        )}
      </Modal>
    </div>
  );
}
