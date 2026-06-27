"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { staffAccessApi } from "@/lib/api";
import type { StaffAccessInfoRes } from "@/lib/types";
import Icon from "@/components/icon";
import AuthShell from "@/components/auth-shell";

type ViewState = "loading" | "ready" | "accepted" | "declined" | "redirecting" | "error";

export default function StaffAccessPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [info, setInfo] = useState<StaffAccessInfoRes | null>(null);
  const [state, setState] = useState<ViewState>("loading");
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const t = url.searchParams.get("token");
    if (!t) { setState("error"); setError("Invalid or missing invitation link."); return; }
    setToken(t);
    staffAccessApi.validate(t)
      .then((res) => {
        if (res.data.status === "ACCEPTED" || res.data.status === "ACTIVE") {
          setState("redirecting");
          router.replace("/staff/login");
          return;
        }
        setInfo(res.data);
        setState("ready");
      })
      .catch((err) => { setState("error"); setError(err instanceof Error ? err.message : "This invitation link is invalid."); });
  }, [router]);

  async function handleAccept() {
    setActionLoading(true);
    setError("");
    try {
      await staffAccessApi.accept(token);
      setState("accepted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept invitation");
    } finally { setActionLoading(false); }
  }

  async function handleDecline() {
    setActionLoading(true);
    setError("");
    try {
      await staffAccessApi.decline(token);
      setState("declined");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to decline invitation");
    } finally { setActionLoading(false); }
  }

  return (
    <AuthShell wide>
      <h1 className="auth-form-heading">Staff invitation</h1>
      <p className="auth-form-sub">You&apos;ve been invited to join the event team</p>

      {error && (
        <div className="auth-alert auth-alert--error">
          <Icon name="alert-circle" size={15} />
          {error}
        </div>
      )}

      {(state === "loading" || state === "redirecting") && (
        <p style={{ fontSize: 14, color: "var(--text-secondary)", textAlign: "center", padding: "24px 0" }}>
          {state === "redirecting" ? "Already accepted — taking you to sign in…" : "Loading invitation…"}
        </p>
      )}

      {state === "error" && !error && (
        <div className="auth-alert auth-alert--error">
          <Icon name="alert-circle" size={15} />
          This invitation link is invalid or has expired.
        </div>
      )}

      {state === "ready" && info && (
        <div>
          <div style={{ background: "var(--bg-subtle)", borderRadius: "var(--radius)", padding: "16px 18px", marginBottom: 24, display: "grid", gap: 12 }}>
            <InfoRow label="Event" value={info.eventTitle} bold />
            <InfoRow label="Your role" value={info.eventRole.replace(/_/g, " ")} />
            <InfoRow label="Event dates" value={`${info.eventStartDate} – ${info.eventEndDate}`} />
            {info.venueName && <InfoRow label="Venue" value={info.venueName} />}
            <InfoRow label="Invited as" value={info.fullName} />
          </div>

          {info.expired ? (
            <div className="auth-alert auth-alert--error">
              <Icon name="alert-circle" size={15} />
              This invitation has expired.
            </div>
          ) : info.status !== "INVITED" ? (
            <div className="auth-alert auth-alert--success">
              <Icon name="check" size={15} />
              This invitation has already been {info.status.toLowerCase()}.
            </div>
          ) : (
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button
                className="btn btn--outline btn--block"
                style={{ color: "var(--error)", borderColor: "var(--error)", height: 44, fontSize: 15 }}
                disabled={actionLoading}
                onClick={handleDecline}>
                Decline
              </button>
              <button
                className={`btn btn--success btn--block ${actionLoading ? "btn--loading" : ""}`}
                style={{ height: 44, fontSize: 15 }}
                disabled={actionLoading}
                onClick={handleAccept}>
                Accept invitation
              </button>
            </div>
          )}
        </div>
      )}

      {state === "accepted" && (
        <div>
          <div className="auth-alert auth-alert--success">
            <Icon name="check" size={15} />
            Invitation accepted! You&apos;re now confirmed as event staff.
          </div>
          <button
            className="btn btn--primary btn--block"
            style={{ marginTop: 8, height: 44, fontSize: 15 }}
            onClick={() => router.push("/staff/login")}>
            Sign in to your staff portal
          </button>
        </div>
      )}

      {state === "declined" && (
        <div className="auth-alert auth-alert--error" style={{ justifyContent: "center" }}>
          <Icon name="x" size={15} />
          You&apos;ve declined this invitation.
        </div>
      )}

      {state !== "redirecting" && state !== "accepted" && (
        <>
          <div className="auth-form-divider" style={{ marginTop: 24 }} />
          <p className="auth-form-footer">
            Already accepted?{" "}
            <Link href="/staff/login">Sign in to your staff portal</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}

function InfoRow({ label, value, bold }: { label: string; value: string | null; bold?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, fontSize: 14 }}>
      <span style={{ color: "var(--text-secondary)", flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: bold ? 600 : 500, textAlign: "right" }}>{value || "—"}</span>
    </div>
  );
}
