"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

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
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <div className="login-card__brand-icon"><Logo /></div>
          <h1>Forgot Password</h1>
          <p>Enter your username or email to receive a reset link</p>
        </div>

        {sent ? (
          <div className="login-card__success">
            <Icon name="check" size={16} />
            Password reset email sent. Check your inbox.
          </div>
        ) : (
          <>
            {error && (
              <div className="login-card__error">
                <Icon name="alert-circle" size={16} />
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
                style={{ marginTop: 8 }}>
                Send Reset Link
              </button>
            </form>
          </>
        )}

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
