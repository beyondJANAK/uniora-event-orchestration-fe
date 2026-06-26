"use client";
import { useState, useRef, useEffect, type ChangeEvent, type FormEvent } from "react";
import { authApi, storageApi, organizerRevenueApi } from "@/lib/api";
import type { PayoutMethodType } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

type Tab = "profile" | "security" | "payout";

export default function SettingsPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();

  const isOrganizer = user?.userType === "EVENT_ORGANIZER";
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  // ── Payout ────────────────────────────────────────────────────────────────
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutSaving, setPayoutSaving] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    payoutMethod: "BANK" as PayoutMethodType,
    bankName: "", accountHolderName: "", accountNumber: "", walletId: "",
  });

  useEffect(() => {
    if (!isOrganizer) return;
    setPayoutLoading(true);
    organizerRevenueApi.getPayoutAccount()
      .then((res) => setPayoutForm({
        payoutMethod: res.data.payoutMethod || "BANK",
        bankName: res.data.bankName || "",
        accountHolderName: res.data.accountHolderName || "",
        accountNumber: res.data.accountNumber || "",
        walletId: res.data.walletId || "",
      }))
      .catch(() => {})
      .finally(() => setPayoutLoading(false));
  }, [isOrganizer]);

  async function handlePayoutSubmit(e: FormEvent) {
    e.preventDefault();
    setPayoutSaving(true);
    try {
      await organizerRevenueApi.savePayoutAccount(payoutForm);
      toast("Payout account saved", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setPayoutSaving(false);
    }
  }

  // ── Security ───────────────────────────────────────────────────────────────
  const [pwLoading, setPwLoading] = useState(false);
  const [pwForm, setPwForm] = useState({ password: "", newPassword: "", confirmPassword: "" });

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) { toast("Min 6 characters", "error"); return; }
    if (pwForm.newPassword !== pwForm.confirmPassword) { toast("Passwords don't match", "error"); return; }
    setPwLoading(true);
    try {
      await authApi.changePassword(pwForm);
      toast("Password changed", "success");
      setPwForm({ password: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setPwLoading(false);
    }
  }

  // ── Profile ────────────────────────────────────────────────────────────────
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

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "profile", label: "Profile", icon: "user" },
    { id: "security", label: "Security", icon: "lock" },
    ...(isOrganizer ? [{ id: "payout" as Tab, label: "Payout", icon: "wallet" }] : []),
  ];

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Settings</h1>
        <p className="page__subtitle">Manage your account preferences</p>
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        {tabs.map((t) => (
          <button key={t.id}
            className={`tabs__tab${activeTab === t.id ? " tabs__tab--active" : ""}`}
            onClick={() => setActiveTab(t.id)}>
            <Icon name={t.icon} size={15} />
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <div className="card">
          <div className="card__header"><h2 className="card__title">Profile Info</h2></div>
          <div className="card__body">
            <div style={{ display: "grid", gap: 12, maxWidth: 480, marginBottom: 24, padding: "16px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)" }}>
              {([["Username", `@${user?.username}`], ["Role", user?.role], ["Account Type", user?.userType?.replace(/_/g, " ")]] as [string, string | undefined][]).map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                  <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
                  <span style={{ fontWeight: 500 }}>{v || "—"}</span>
                </div>
              ))}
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
                  placeholder="+977 98XXXXXXXX" />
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
                <Icon name="user" size={16} /> Save Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="card">
          <div className="card__header"><h2 className="card__title">Change Password</h2></div>
          <div className="card__body">
            <form onSubmit={handlePasswordSubmit} style={{ maxWidth: 400 }}>
              <div className="form-group">
                <label>Current Password</label>
                <input type="password" className="form-input"
                  value={pwForm.password} onChange={(e) => setPwForm({ ...pwForm, password: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input type="password" className="form-input"
                  value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required minLength={6} />
              </div>
              <div className="form-group">
                <label>Confirm New Password</label>
                <input type="password" className="form-input"
                  value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
              </div>
              <button type="submit" className={`btn btn--primary ${pwLoading ? "btn--loading" : ""}`}
                disabled={pwLoading || !pwForm.password || !pwForm.newPassword || !pwForm.confirmPassword}>
                <Icon name="lock" size={16} /> Update Password
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "payout" && isOrganizer && (
        <div className="card">
          <div className="card__header">
            <h2 className="card__title">Payout Account</h2>
            <p className="card__subtitle" style={{ fontSize: 13, color: "var(--text-tertiary)", marginTop: 4 }}>
              Where Uniora sends your net earnings after platform commission
            </p>
          </div>
          <div className="card__body">
            {payoutLoading ? <div className="skeleton" style={{ height: 160 }} /> : (
              <form onSubmit={handlePayoutSubmit} style={{ maxWidth: 400 }}>
                <div className="form-group">
                  <label>Payout Method</label>
                  <select className="form-select" value={payoutForm.payoutMethod}
                    onChange={(e) => setPayoutForm({ ...payoutForm, payoutMethod: e.target.value as PayoutMethodType })}>
                    <option value="BANK">Bank Transfer</option>
                    <option value="ESEWA">eSewa</option>
                    <option value="KHALTI">Khalti</option>
                  </select>
                </div>
                {payoutForm.payoutMethod === "BANK" ? (
                  <>
                    <div className="form-group">
                      <label>Bank Name</label>
                      <input type="text" className="form-input" value={payoutForm.bankName}
                        onChange={(e) => setPayoutForm({ ...payoutForm, bankName: e.target.value })}
                        placeholder="e.g. Nepal Investment Bank" />
                    </div>
                    <div className="form-group">
                      <label>Account Holder Name</label>
                      <input type="text" className="form-input" value={payoutForm.accountHolderName}
                        onChange={(e) => setPayoutForm({ ...payoutForm, accountHolderName: e.target.value })}
                        placeholder="Full name on the account" />
                    </div>
                    <div className="form-group">
                      <label>Account Number</label>
                      <input type="text" className="form-input" value={payoutForm.accountNumber}
                        onChange={(e) => setPayoutForm({ ...payoutForm, accountNumber: e.target.value })}
                        placeholder="Bank account number" />
                    </div>
                  </>
                ) : (
                  <div className="form-group">
                    <label>{payoutForm.payoutMethod === "ESEWA" ? "eSewa" : "Khalti"} ID / Phone</label>
                    <input type="text" className="form-input" value={payoutForm.walletId}
                      onChange={(e) => setPayoutForm({ ...payoutForm, walletId: e.target.value })}
                      placeholder="Registered phone number" />
                  </div>
                )}
                <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 16, lineHeight: 1.6 }}>
                  Uniora collects all online payments centrally and pays out your net earnings (after platform commission) to this account periodically.
                </p>
                <button type="submit" className={`btn btn--primary ${payoutSaving ? "btn--loading" : ""}`} disabled={payoutSaving}>
                  <Icon name="wallet" size={16} /> Save Payout Account
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <Modal open={imagePreviewOpen} onClose={() => setImagePreviewOpen(false)} title="Profile Picture" width="min(92vw, 420px)">
        {currentImageUrl && (
          <img src={currentImageUrl} alt="Profile" style={{ width: "100%", borderRadius: "var(--radius-sm)", display: "block" }} />
        )}
      </Modal>
    </div>
  );
}
