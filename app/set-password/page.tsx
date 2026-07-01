"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

export default function SetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const t = url.searchParams.get("token");
    if (!t) { setError("Invalid or missing reset token."); return; }
    setToken(t);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { setError("Passwords do not match."); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setError("");
    setLoading(true);
    try {
      await authApi.setPassword({ token, password: form.password, confirmPassword: form.confirmPassword });
      router.push("/login?passwordReset=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth-form-heading">Set New Password</h1>
      <p className="auth-form-sub">Choose a strong new password for your account</p>

      {error && (
        <div className="auth-alert auth-alert--error">
          <Icon name="alert-circle" size={15} />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="password">New Password</label>
          <div className="form-input--password-wrap">
            <input id="password" type={show ? "text" : "password"} className="form-input"
              placeholder="Enter new password" minLength={6}
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              required autoFocus />
            <button type="button" className="form-input--password-toggle"
              onClick={() => setShow(!show)} tabIndex={-1}>
              <Icon name={show ? "eye-off" : "eye"} size={18} />
            </button>
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm Password</label>
          <input id="confirmPassword" type={show ? "text" : "password"} className="form-input"
            placeholder="Confirm new password"
            value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required />
        </div>
        <button type="submit"
          disabled={loading || !form.password || !form.confirmPassword || !token}
          className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
          style={{ marginTop: 4, height: 44, fontSize: 15 }}>
          Set Password
        </button>
      </form>

      <p className="auth-form-footer" style={{ marginTop: 24 }}>
        <Link href="/login">← Back to Sign In</Link>
      </p>
    </AuthShell>
  );
}
