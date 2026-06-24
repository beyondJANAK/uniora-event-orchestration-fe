"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { staffLoginApi, setStaffSession } from "@/lib/api";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

export default function StaffLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await staffLoginApi.requestOtp(email);
      setInfo("A 6-digit code has been sent to your email.");
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await staffLoginApi.verifyOtp(email, otp);
      setStaffSession(res.data);
      router.push("/staff/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid or expired code");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <div className="login-card__brand-icon"><Logo /></div>
          <h1>Staff Login</h1>
          <p>For event volunteers and gate keepers</p>
        </div>

        {error && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
            {error}
          </div>
        )}
        {info && (
          <div className="login-card__success">
            <Icon name="check" size={16} />
            {info}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleRequestOtp}>
            <div className="form-group">
              <label htmlFor="staffEmail">Email</label>
              <input id="staffEmail" type="email" className="form-input"
                placeholder="you@example.com" value={email}
                onChange={(e) => setEmail(e.target.value)}
                required autoFocus autoComplete="email" />
            </div>
            <button type="submit" disabled={loading || !email}
              className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
              style={{ marginTop: 8 }}>
              Send login code
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp}>
            <div className="form-group">
              <label htmlFor="staffOtp">6-digit code</label>
              <input id="staffOtp" type="text" inputMode="numeric" maxLength={6}
                className="form-input" placeholder="••••••" value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required autoFocus autoComplete="one-time-code" />
            </div>
            <button type="submit" disabled={loading || otp.length !== 6}
              className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
              style={{ marginTop: 8 }}>
              Verify & sign in
            </button>
            <button type="button"
              className="btn btn--outline btn--block"
              style={{ marginTop: 8 }}
              onClick={() => { setStep("email"); setOtp(""); setInfo(""); setError(""); }}>
              Use a different email
            </button>
          </form>
        )}

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Admin / Organizer sign in</Link>
        </p>
      </div>
    </div>
  );
}
