"use client";

import { useState, useRef, type FormEvent, type KeyboardEvent, type ClipboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { staffLoginApi, setStaffSession } from "@/lib/api";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

/* ─── 6-box OTP input ─── */
function OtpBoxes({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = Array.from({ length: 6 }, () => useRef<HTMLInputElement>(null));

  function handleKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = value.split("");
      if (next[i]) {
        next[i] = "";
        onChange(next.join(""));
      } else if (i > 0) {
        refs[i - 1].current?.focus();
        next[i - 1] = "";
        onChange(next.join(""));
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      refs[i - 1].current?.focus();
    } else if (e.key === "ArrowRight" && i < 5) {
      refs[i + 1].current?.focus();
    }
  }

  function handleInput(i: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    if (!digit) return;
    const next = value.padEnd(6, "").split("");
    next[i] = digit;
    onChange(next.join("").trim());
    if (i < 5) refs[i + 1].current?.focus();
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(digits.padEnd(6, "").slice(0, 6).trimEnd());
    const focusIdx = Math.min(digits.length, 5);
    refs[focusIdx].current?.focus();
  }

  return (
    <div className="otp-boxes">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={refs[i]}
          type="text"
          inputMode="numeric"
          maxLength={1}
          className="otp-box"
          value={value[i] || ""}
          autoFocus={i === 0}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          onChange={(e) => handleInput(i, e.target.value)}
          onKeyDown={(e) => handleKey(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}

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
    setError(""); setInfo(""); setLoading(true);
    try {
      await staffLoginApi.requestOtp(email);
      setInfo("A 6-digit code has been sent to your email.");
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not send OTP");
    } finally { setLoading(false); }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const res = await staffLoginApi.verifyOtp(email, otp);
      setStaffSession(res.data);
      router.push("/staff/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid or expired code");
      setOtp("");
    } finally { setLoading(false); }
  }

  return (
    <AuthShell>
      <h1 className="auth-form-heading">Staff sign in</h1>
      <p className="auth-form-sub">For event volunteers and gate keepers</p>

      {error && (
        <div className="auth-alert auth-alert--error">
          <Icon name="alert-circle" size={15} />{error}
        </div>
      )}
      {info && (
        <div className="auth-alert auth-alert--success">
          <Icon name="check" size={15} />{info}
        </div>
      )}

      {step === "email" && (
        <form onSubmit={handleRequestOtp}>
          <div className="form-group">
            <label htmlFor="staffEmail">Email address</label>
            <input id="staffEmail" type="email" className="form-input"
              placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)}
              required autoFocus autoComplete="email" />
          </div>
          <button type="submit" disabled={loading || !email}
            className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
            style={{ marginTop: 4, height: 44, fontSize: 15 }}>
            Send login code
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp}>
          <div className="form-group" style={{ alignItems: "center", gap: 0 }}>
            <label style={{ textAlign: "center", marginBottom: 20, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Enter the 6-digit code sent to<br /><strong style={{ color: "var(--text)" }}>{email}</strong>
            </label>
            <OtpBoxes value={otp} onChange={setOtp} />
          </div>
          <button type="submit" disabled={loading || otp.replace(/\s/g, "").length < 6}
            className={`btn btn--primary btn--block ${loading ? "btn--loading" : ""}`}
            style={{ marginTop: 28, height: 46, fontSize: 15, fontWeight: 600 }}>
            {loading ? "Verifying…" : "Verify & Sign In"}
          </button>
          <div style={{ textAlign: "center", marginTop: 16 }}>
            <button type="button"
              style={{ background: "none", border: "none", color: "var(--text-secondary)", fontSize: 13.5, cursor: "pointer", padding: "4px 8px", borderRadius: 6, transition: "color .12s" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
              onClick={() => { setStep("email"); setOtp(""); setInfo(""); setError(""); }}>
              ← Use a different email
            </button>
          </div>
        </form>
      )}

      <div className="auth-form-divider" style={{ marginTop: 24 }} />
      <p className="auth-form-footer">
        Admin or organizer?{" "}<Link href="/login">Sign in here</Link>
      </p>
    </AuthShell>
  );
}
