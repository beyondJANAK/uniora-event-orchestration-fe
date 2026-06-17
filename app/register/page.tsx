"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi, storageApi } from "@/lib/api";
import Icon from "@/components/icon";
import FilePreviewModal from "@/components/file-preview-modal";

const USER_TYPE_OPTIONS = [
  { value: "CUSTOMER",         label: "Customer" },
  { value: "EVENT_ORGANIZER",  label: "Event Organizer" },
];

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",
    phoneNumber: "",
    userType: "CUSTOMER",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [docUploading, setDocUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function field(key: keyof typeof form) {
    return (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setDocFile(f);
  }

  function removeFile() {
    setDocFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validate(): string {
    if (!form.username.trim())  return "Username is required";
    if (!form.fullName.trim())  return "Full name is required";
    if (!form.email.trim())     return "Email is required";
    if (!form.password)         return "Password is required";
    if (form.password !== form.confirmPassword) return "Passwords do not match";
    if (form.userType === "EVENT_ORGANIZER" && !docFile)
      return "Verification document is required for Event Organizers";
    return "";
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    setLoading(true);
    try {
      let verificationDocumentId: number | undefined;

      if (form.userType === "EVENT_ORGANIZER" && docFile) {
        setDocUploading(true);
        const uploadRes = await storageApi.uploadVerificationDocument(docFile);
        verificationDocumentId = uploadRes.data[0].id;
        setDocUploading(false);
      }

      await authApi.register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        userType: form.userType,
        verificationDocumentId,
      });

      router.push("/login?registered=1");
    } catch (err: unknown) {
      setDocUploading(false);
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  const isOrganizer = form.userType === "EVENT_ORGANIZER";
  const submitting = loading || docUploading;

  return (
    <div className="login-page">
      <div className="login-card" style={{ maxWidth: 520 }}>
        <div className="login-card__brand">
          <div className="login-card__brand-icon">U</div>
          <h1>Create Account</h1>
          <p>Join Uniora to get started</p>
        </div>

        {error && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <div className="form-group">
            <label>Account Type</label>
            <select className="form-select" value={form.userType} onChange={field("userType")}>
              {USER_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="fullName">Full Name</label>
            <input id="fullName" type="text" className="form-input"
              placeholder="Your full name" value={form.fullName}
              onChange={field("fullName")} required autoFocus />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-username">Username</label>
              <input id="reg-username" type="text" className="form-input"
                placeholder="Username" value={form.username}
                onChange={field("username")} required autoComplete="username" />
            </div>
            <div className="form-group">
              <label htmlFor="reg-email">Email</label>
              <input id="reg-email" type="email" className="form-input"
                placeholder="you@example.com" value={form.email}
                onChange={field("email")} required autoComplete="email" />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reg-phone">Phone Number <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
            <input id="reg-phone" type="tel" className="form-input"
              placeholder="+977 98XXXXXXXX" value={form.phoneNumber}
              onChange={field("phoneNumber")} autoComplete="tel" />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="reg-password">Password</label>
              <div className="form-input--password-wrap">
                <input id="reg-password" type={showPassword ? "text" : "password"}
                  className="form-input" placeholder="Min 6 characters"
                  value={form.password} onChange={field("password")}
                  required autoComplete="new-password" />
                <button type="button" className="form-input--password-toggle"
                  onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                  <Icon name={showPassword ? "eye-off" : "eye"} size={18} />
                </button>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="reg-confirm">Confirm Password</label>
              <input id="reg-confirm" type={showPassword ? "text" : "password"}
                className="form-input" placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={field("confirmPassword")}
                required autoComplete="new-password" />
            </div>
          </div>

          {isOrganizer && (
            <div className="form-group">
              <label>Verification Document <span style={{ color: "var(--error)", fontWeight: 500 }}>*</span></label>
              <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 8 }}>
                Upload a business registration certificate, government ID, or other official document to verify your organizer status.
              </p>
              {docFile ? (
                <div className="file-upload-selected" style={{ cursor: "pointer" }} onClick={() => setDocPreviewOpen(true)} title="Click to preview">
                  <Icon name="file-text" size={16} />
                  <span className="file-upload-selected__name">{docFile.name}</span>
                  <span className="file-upload-selected__size">
                    ({(docFile.size / 1024).toFixed(1)} KB)
                  </span>
                  <button type="button" className="file-upload-selected__remove" onClick={(e) => { e.stopPropagation(); removeFile(); }} aria-label="Remove file">
                    <Icon name="x" size={14} />
                  </button>
                </div>
              ) : (
                <label className="file-upload-label" htmlFor="doc-upload">
                  <Icon name="upload" size={18} />
                  <span>Click to upload document</span>
                  <span style={{ fontSize: 11, color: "var(--text-tertiary)" }}>PDF, JPG, PNG up to 100 MB</span>
                  <input id="doc-upload" ref={fileInputRef} type="file"
                    className="file-upload-input" accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange} />
                </label>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !form.username || !form.email || !form.password}
            className={`btn btn--primary btn--block ${submitting ? "btn--loading" : ""}`}
            style={{ marginTop: 8 }}
          >
            {docUploading ? "Uploading document…" : loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
      <FilePreviewModal file={docFile} open={docPreviewOpen} onClose={() => setDocPreviewOpen(false)} />
    </div>
  );
}
