"use client";

import { useState, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

export default function RegisterPage() {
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function field(key: keyof typeof form) {
    return (e: ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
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

    const validationError = validate();
    if (validationError) { setError(validationError); return; }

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
    <div className="login-page">
      <div className="login-card" style={{ maxWidth: 460 }}>
        <div className="login-card__brand">
          <Link href="/" className="login-card__brand-icon" style={{ display: "inline-flex" }}><Logo /></Link>
          <h1>Create Account</h1>
          <p>Join Uniora to discover and attend events</p>
        </div>

        {error && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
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
            <label htmlFor="reg-phone">Phone Number <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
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

          <button
            type="submit"
            disabled={loading || !form.username || !form.email || !form.password}
            className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
            style={{ marginTop: 8 }}
          >
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Sign in</Link>
        </p>
        <p style={{ textAlign: "center", marginTop: 8, fontSize: 14, color: "var(--text-secondary)" }}>
          Organizing an event?{" "}
          <Link href="/organizer/register" style={{ color: "var(--accent)", fontWeight: 500 }}>Register as an organizer</Link>
        </p>
      </div>
    </div>
  );
}
