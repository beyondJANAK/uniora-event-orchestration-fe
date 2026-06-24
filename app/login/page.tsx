"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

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
      router.push(loggedInUser.userType === "CUSTOMER" ? "/account" : "/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <div className="login-card__brand-icon"><Logo /></div>
          <h1>Uniora</h1>
          <p>Sign in to your account</p>
        </div>

        {registered && (
          <div className="login-card__success">
            <Icon name="check" size={16} />
            Account created! Check your email to verify it before signing in.
          </div>
        )}

        {verified && (
          <div className="login-card__success">
            <Icon name="check" size={16} />
            Email verified! Sign in to continue.
          </div>
        )}

        {passwordReset && (
          <div className="login-card__success">
            <Icon name="check" size={16} />
            Password updated! Sign in with your new password.
          </div>
        )}

        {error && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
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
            <label htmlFor="password">Password</label>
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
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}>
            <Link href="/forgot-password" style={{ fontSize: 13, color: "var(--accent)" }}>Forgot password?</Link>
          </div>
          <button type="submit" disabled={loading || !username || !password}
            className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
            style={{ marginTop: 8 }}>
            Sign in
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          Don&apos;t have an account?{" "}
          <Link href="/register" style={{ color: "var(--accent)", fontWeight: 500 }}>Register</Link>
        </p>
      </div>
    </div>
  );
}
