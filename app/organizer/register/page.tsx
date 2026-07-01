"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi, storageApi } from "@/lib/api";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";
import FilePreviewModal from "@/components/file-preview-modal";

export default function OrganizerRegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    username: "", email: "", password: "", confirmPassword: "", fullName: "", phoneNumber: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [docUploading, setDocUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function field(key: keyof typeof form) {
    return (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setDocFile(e.target.files?.[0] ?? null);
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
    if (!docFile) return "Verification document is required";
    return "";
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const err = validate();
    if (err) { setError(err); return; }
    setLoading(true);
    try {
      let verificationDocumentId: number | undefined;
      if (docFile) {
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
        userType: "EVENT_ORGANIZER",
        verificationDocumentId,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setDocUploading(false);
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  const submitting = loading || docUploading;

  if (submitted) {
    return (
      <AuthShell>
        <div style={{ textAlign: "center", paddingTop: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--success-light)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
            <Icon name="check" size={26} />
          </div>
          <h1 className="auth-form-heading" style={{ marginBottom: 8 }}>Application Submitted</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.7, marginBottom: 28 }}>
            Your organizer application has been received. Our team will review your
            verification document and email you once approved.
          </p>
          <Link href="/login" className="btn btn--primary btn--block" style={{ height: 44, fontSize: 15 }}>
            Go to Sign In
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide>
      <h1 className="auth-form-heading">Become an Organizer</h1>
      <p className="auth-form-sub">Create and manage your own events on Uniora</p>

      {error && (
        <div className="auth-alert auth-alert--error">
          <Icon name="alert-circle" size={15} />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="fullName">Full Name</label>
          <input id="fullName" type="text" className="form-input"
            placeholder="Your full name" value={form.fullName}
            onChange={field("fullName")} required autoFocus />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="org-username">Username</label>
            <input id="org-username" type="text" className="form-input"
              placeholder="Username" value={form.username}
              onChange={field("username")} required autoComplete="username" />
          </div>
          <div className="form-group">
            <label htmlFor="org-email">Email</label>
            <input id="org-email" type="email" className="form-input"
              placeholder="you@example.com" value={form.email}
              onChange={field("email")} required autoComplete="email" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="org-phone">Phone Number</label>
          <input id="org-phone" type="tel" className="form-input"
            placeholder="+977 98XXXXXXXX" value={form.phoneNumber}
            onChange={field("phoneNumber")} required autoComplete="tel" />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="org-password">Password</label>
            <div className="form-input--password-wrap">
              <input id="org-password" type={showPassword ? "text" : "password"}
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
            <label htmlFor="org-confirm">Confirm Password</label>
            <input id="org-confirm" type={showPassword ? "text" : "password"}
              className="form-input" placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={field("confirmPassword")}
              required autoComplete="new-password" />
          </div>
        </div>

        <div className="form-group">
          <label>
            Verification Document <span style={{ color: "var(--error)", fontWeight: 500 }}>*</span>
          </label>
          <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 8 }}>
            Upload a business certificate, government ID, or official document.
            An admin reviews this before approving your account.
          </p>
          {docFile ? (
            <div className="file-upload-selected" style={{ cursor: "pointer" }}
              onClick={() => setDocPreviewOpen(true)} title="Click to preview">
              <Icon name="file-text" size={16} />
              <span className="file-upload-selected__name">{docFile.name}</span>
              <span className="file-upload-selected__size">({(docFile.size / 1024).toFixed(1)} KB)</span>
              <button type="button" className="file-upload-selected__remove"
                onClick={(e) => { e.stopPropagation(); removeFile(); }} aria-label="Remove file">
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

        <button type="submit"
          disabled={submitting || !form.username || !form.email || !form.password}
          className={`btn btn--primary btn--block ${submitting ? "btn--loading" : ""}`}
          style={{ marginTop: 4, height: 44, fontSize: 15 }}>
          {docUploading ? "Uploading document…" : loading ? "Submitting…" : "Submit Application"}
        </button>
      </form>

      <div className="auth-form-divider" style={{ marginTop: 24 }} />

      <p className="auth-form-footer">
        Already have an account?{" "}
        <Link href="/login">Sign in</Link>
      </p>
      <p className="auth-form-footer">
        Just here to attend?{" "}
        <Link href="/register">Register as a customer</Link>
      </p>

      <FilePreviewModal file={docFile} open={docPreviewOpen} onClose={() => setDocPreviewOpen(false)} />
    </AuthShell>
  );
}
