"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { staffAccessApi } from "@/lib/api";
import type { StaffAccessInfoRes } from "@/lib/types";
import Icon from "@/components/icon";
import Logo from "@/components/logo";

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
        // Already accepted on a previous visit - this link's only job was accept/decline,
        // so jump straight to the staff sign-in flow instead of showing it again.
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
    try {
      await staffAccessApi.accept(token);
      setState("accepted");
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to accept invitation"); }
    finally { setActionLoading(false); }
  }

  async function handleDecline() {
    setActionLoading(true);
    try {
      await staffAccessApi.decline(token);
      setState("declined");
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to decline invitation"); }
    finally { setActionLoading(false); }
  }

  return (
    <div className="login-page">
      <div className="login-card" style={{ maxWidth: 460 }}>
        <div className="login-card__brand">
          <div className="login-card__brand-icon"><Logo /></div>
          <h1>Event Staff Invitation</h1>
        </div>

        {(state === "loading" || state === "redirecting") && (
          <p style={{ textAlign: "center", color: "var(--text-secondary)" }}>
            {state === "redirecting" ? "Already accepted - taking you to sign in…" : "Loading invitation…"}
          </p>
        )}

        {state === "error" && (
          <div className="login-card__error">
            <Icon name="alert-circle" size={16} />
            {error}
          </div>
        )}

        {state === "ready" && info && (
          <div>
            <div style={{ display: "grid", gap: 10, marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span style={{ color: "var(--text-tertiary)" }}>Event</span><span style={{ fontWeight: 600 }}>{info.eventTitle}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span style={{ color: "var(--text-tertiary)" }}>Role</span><span style={{ fontWeight: 500 }}>{info.eventRole.replace(/_/g, " ")}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span style={{ color: "var(--text-tertiary)" }}>Dates</span><span style={{ fontWeight: 500 }}>{info.eventStartDate} – {info.eventEndDate}</span></div>
              {info.venueName && <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span style={{ color: "var(--text-tertiary)" }}>Venue</span><span style={{ fontWeight: 500 }}>{info.venueName}</span></div>}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span style={{ color: "var(--text-tertiary)" }}>Invited as</span><span style={{ fontWeight: 500 }}>{info.fullName}</span></div>
            </div>

            {info.expired ? (
              <div className="login-card__error"><Icon name="alert-circle" size={16} /> This invitation has expired.</div>
            ) : info.status !== "INVITED" ? (
              <div className="login-card__success"><Icon name="check" size={16} /> This invitation has already been {info.status.toLowerCase()}.</div>
            ) : (
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn btn--outline btn--block" style={{ color: "var(--error)", borderColor: "var(--error)" }}
                  disabled={actionLoading} onClick={handleDecline}>Decline</button>
                <button className={`btn btn--success btn--block ${actionLoading ? "btn--loading" : ""}`}
                  disabled={actionLoading} onClick={handleAccept}>Accept</button>
              </div>
            )}
          </div>
        )}

        {state === "accepted" && (
          <div>
            <div className="login-card__success">
              <Icon name="check" size={16} />
              Invitation accepted! You&apos;re now active staff for this event.
            </div>
            <button className="btn btn--primary btn--block" style={{ marginTop: 8 }}
              onClick={() => router.push("/staff/login")}>
              Sign In
            </button>
          </div>
        )}

        {state === "declined" && (
          <div style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: 14 }}>
            You&apos;ve declined this invitation.
          </div>
        )}

        {state !== "redirecting" && state !== "accepted" && (
          <p style={{ textAlign: "center", marginTop: 20, fontSize: 14, color: "var(--text-secondary)" }}>
            <Link href="/login" style={{ color: "var(--accent)", fontWeight: 500 }}>Go to Sign In</Link>
          </p>
        )}
      </div>
    </div>
  );
}
