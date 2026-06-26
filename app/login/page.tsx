"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);
  const [passwordReset, setPasswordReset] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("registered") === "1") setRegistered(true);
    if (url.searchParams.get("passwordReset") === "1") setPasswordReset(true);
    if (url.searchParams.get("verified") === "1") setVerified(true);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const loggedInUser = await login(username, password);
      router.push(loggedInUser.userType === "CUSTOMER" ? "/" : "/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth-form-heading">Welcome back</h1>
      <p className="auth-form-sub">Sign in to your Uniora account</p>

      {registered && (
        <div className="auth-alert auth-alert--success">
          <Icon name="check" size={15} />
          Account created! Check your email to verify before signing in.
        </div>
      )}
      {verified && (
        <div className="auth-alert auth-alert--success">
          <Icon name="check" size={15} />
          Email verified — you can now sign in.
        </div>
      )}
      {passwordReset && (
        <div className="auth-alert auth-alert--success">
          <Icon name="check" size={15} />
          Password updated! Sign in with your new password.
        </div>
      )}
      {error && (
        <div className="auth-alert auth-alert--error">
          <Icon name="alert-circle" size={15} />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input id="username" type="text" className="form-input"
            placeholder="Enter your username" value={username}
            onChange={(e) => setUsername(e.target.value)}
            required autoFocus autoComplete="username" />
        </div>
        <div className="form-group">
          <label htmlFor="password">
            <span>Password</span>
            <Link href="/forgot-password" style={{ float: "right", fontSize: 12, color: "var(--accent)", fontWeight: 500 }}>
              Forgot password?
            </Link>
          </label>
          <div className="form-input--password-wrap">
            <input id="password" type={show ? "text" : "password"}
              className="form-input" placeholder="Enter your password"
              value={password} onChange={(e) => setPassword(e.target.value)}
              required autoComplete="current-password" />
            <button type="button" className="form-input--password-toggle"
              onClick={() => setShow(!show)} tabIndex={-1}>
              <Icon name={show ? "eye-off" : "eye"} size={18} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading || !username || !password}
          className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
          style={{ marginTop: 4, height: 44, fontSize: 15 }}>
          Sign in
        </button>
      </form>

      <div className="auth-form-divider" style={{ marginTop: 24 }} />

      <p className="auth-form-footer">
        Don&apos;t have an account?{" "}
        <Link href="/register">Create one free</Link>
      </p>
      <p className="auth-form-footer">
        Organizing events?{" "}
        <Link href="/organizer/register">Apply as organizer</Link>
      </p>
    </AuthShell>
  );
}
