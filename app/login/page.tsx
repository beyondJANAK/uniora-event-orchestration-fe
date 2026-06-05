"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Icon from "@/components/icon";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      router.push("/dashboard");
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
          <div className="login-card__brand-icon">U</div>
          <h1>Uniora Admin</h1>
          <p>Sign in to access the admin portal</p>
        </div>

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
          <button type="submit" disabled={loading || !username || !password}
            className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
            style={{ marginTop: 8 }}>
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
