"use client";

import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi, storageApi } from "@/lib/api";
import Icon from "@/components/icon";
import Logo from "@/components/logo";
import FilePreviewModal from "@/components/file-preview-modal";

export default function OrganizerRegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",
    phoneNumber: "",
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
    return (e: ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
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
    if (!docFile) return "Verification document is required for event organizers";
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
      <div className="login-page">
        <div className="login-card" style={{ maxWidth: 460 }}>
          <div className="login-card__brand">
            <Link href="/" className="login-card__brand-icon" style={{ display: "inline-flex" }}><Logo /></Link>
            <h1>Application Submitted</h1>
          </div>
          <div className="login-card__success">
            <Icon name="check" size={16} />
            Your organizer application has been received.
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
            Our team will review your verification document and email you once your account is
            approved. You can try signing in afterwards — until then, you&apos;ll see a message
            letting you know your application is still under review.
          </p>
          <Link href="/login?registered=1" className="btn btn--primary btn--block">Go to Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card" style={{ maxWidth: 520 }}>
        <div className="login-card__brand">
          <Link href="/" className="login-card__brand-icon" style={{ display: "inline-flex" }}><Logo /></Link>
          <h1>Become an Organizer</h1>
          <p>Create and manage your own events on Uniora</p>
        </div>

        {error && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 0 }}>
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
            <label htmlFor="reg-phone">Phone Number</label>
            <input id="reg-phone" type="tel" className="form-input"
              placeholder="+977 98XXXXXXXX" value={form.phoneNumber}
              onChange={field("phoneNumber")} required autoComplete="tel" />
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

          <div className="form-group">
            <label>Verification Document <span style={{ color: "var(--error)", fontWeight: 500 }}>*</span></label>
            <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 8 }}>
              Upload a business registration certificate, government ID, or other official document
              to verify your organizer status. An administrator will review this before approving your account.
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

          <button
            type="submit"
            disabled={submitting || !form.username || !form.email || !form.password}
            className={`btn btn--primary btn--block ${submitting ? "btn--loading" : ""}`}
            style={{ marginTop: 8 }}
          >
            {docUploading ? "Uploading document…" : loading ? "Submitting…" : "Submit Application"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          Just here to attend events?{" "}
          <Link href="/register" style={{ color: "var(--accent)", fontWeight: 500 }}>Register as a customer</Link>
        </p>
      </div>
      <FilePreviewModal file={docFile} open={docPreviewOpen} onClose={() => setDocPreviewOpen(false)} />
    </div>
  );
}
