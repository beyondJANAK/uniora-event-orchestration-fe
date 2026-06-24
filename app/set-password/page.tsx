"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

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
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <div className="login-card__brand-icon"><Logo /></div>
          <h1>Set New Password</h1>
          <p>Enter your new password below</p>
        </div>

        {error && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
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
            style={{ marginTop: 8 }}>
            Set Password
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
