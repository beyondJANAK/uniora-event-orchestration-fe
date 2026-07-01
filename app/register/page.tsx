"use client";

import { useState, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    username: "", email: "", password: "", confirmPassword: "", fullName: "", phoneNumber: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function field(key: keyof typeof form) {
    return (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function validate(): string {
    if (!form.username.trim())  return "Username is required";
    if (!form.fullName.trim())  return "Full name is required";
    if (!form.email.trim())     return "Email is required";
    if (!form.password)         return "Password is required";
    if (form.password !== form.confirmPassword) return "Passwords do not match";
    return "";
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const err = validate();
    if (err) { setError(err); return; }
    setLoading(true);
    try {
      await authApi.register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        userType: "CUSTOMER",
      });
      router.push("/login?registered=1");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell wide>
      <h1 className="auth-form-heading">Create your account</h1>
      <p className="auth-form-sub">Join Uniora and start discovering events</p>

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
            <label htmlFor="reg-username">Username</label>
            <input id="reg-username" type="text" className="form-input"
              placeholder="Choose a username" value={form.username}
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
          <label htmlFor="reg-phone">
            Phone <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span>
          </label>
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

        <button type="submit"
          disabled={loading || !form.username || !form.email || !form.password}
          className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
          style={{ marginTop: 4, height: 44, fontSize: 15 }}>
          {loading ? "Creating account…" : "Create Account"}
        </button>
      </form>

      <div className="auth-form-divider" style={{ marginTop: 24 }} />

      <p className="auth-form-footer">
        Already have an account?{" "}
        <Link href="/login">Sign in</Link>
      </p>
      <p className="auth-form-footer">
        Organizing an event?{" "}
        <Link href="/organizer/register">Register as an organizer</Link>
      </p>
    </AuthShell>
  );
}
