"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authApi } from "@/lib/api";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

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
    <AuthShell>
      <div style={{ textAlign: "center", paddingTop: 8 }}>
        {status === "loading" && (
          <>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--bg-subtle)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", animation: "pulse 1.4s ease-in-out infinite" }}>
              <Icon name="mail" size={24} />
            </div>
            <h1 className="auth-form-heading">Verifying Email</h1>
            <p className="auth-form-sub">Please wait while we confirm your email address…</p>
          </>
        )}

        {status === "success" && (
          <>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--success-light)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
              <Icon name="check" size={24} />
            </div>
            <h1 className="auth-form-heading">Email Verified!</h1>
            <div className="auth-alert auth-alert--success" style={{ textAlign: "left", marginTop: 16 }}>
              <Icon name="check" size={15} />
              Email verified successfully! Redirecting you to sign in…
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--error-light, #fee2e2)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
              <Icon name="alert-circle" size={24} />
            </div>
            <h1 className="auth-form-heading">Verification Failed</h1>
            <div className="auth-alert auth-alert--error" style={{ textAlign: "left", marginTop: 16 }}>
              <Icon name="alert-circle" size={15} />
              {message || "Verification failed. The link may have expired."}
            </div>
          </>
        )}

        <p className="auth-form-footer" style={{ marginTop: 28 }}>
          <Link href="/login">← Go to Sign In</Link>
        </p>
      </div>
    </AuthShell>
  );
}
