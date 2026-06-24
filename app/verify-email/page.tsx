"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

export default function VerifyEmailPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Invalid or missing verification token.");
      return;
    }
    authApi.verifyEmail(token)
      .then(() => {
        setStatus("success");
        setTimeout(() => router.replace("/login?verified=1"), 1800);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Verification failed.");
      });
  }, [router]);

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <div className="login-card__brand-icon"><Logo /></div>
          <h1>Email Verification</h1>
        </div>

        {status === "loading" && (
          <p style={{ textAlign: "center", color: "var(--text-secondary)" }}>Verifying your email...</p>
        )}

        {status === "success" && (
          <div className="login-card__success">
            <Icon name="check" size={16} />
            Email verified successfully! Redirecting to sign in…
          </div>
        )}

        {status === "error" && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
            {message || "Verification failed. The link may have expired."}
          </div>
        )}

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
          <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Go to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
