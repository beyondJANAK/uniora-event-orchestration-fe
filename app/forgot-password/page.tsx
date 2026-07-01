"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

export default function ForgotPasswordPage() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authApi.forgotPassword({ username });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth-form-heading">Forgot Password</h1>
      <p className="auth-form-sub">Enter your username or email and we&apos;ll send a reset link</p>

      {sent ? (
        <div className="auth-alert auth-alert--success">
          <Icon name="check" size={15} />
          Password reset email sent. Check your inbox.
        </div>
      ) : (
        <>
          {error && (
            <div className="auth-alert auth-alert--error">
              <Icon name="alert-circle" size={15} />
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">Username or Email</label>
              <input id="username" type="text" className="form-input"
                placeholder="Enter your username or email"
                value={username} onChange={(e) => setUsername(e.target.value)}
                required autoFocus />
            </div>
            <button type="submit" disabled={loading || !username}
              className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
              style={{ marginTop: 4, height: 44, fontSize: 15 }}>
              Send Reset Link
            </button>
          </form>
        </>
      )}

      <p className="auth-form-footer" style={{ marginTop: 24 }}>
        <Link href="/login">← Back to Sign In</Link>
      </p>
    </AuthShell>
  );
}
