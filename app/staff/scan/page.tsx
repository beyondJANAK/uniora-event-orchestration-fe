"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ticketScanApi, getStaffIdentity } from "@/lib/api";
import type { ScanTicketRes } from "@/lib/types";
import Icon from "@/components/icon";
import { Suspense } from "react";

function fmtDateTime(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function ScanPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventId = Number(searchParams.get("eventId"));
  const eventTitle = searchParams.get("eventTitle") || "Event";

  const [manualInput, setManualInput] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanTicketRes | null>(null);
  const [error, setError] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    if (!getStaffIdentity()) { router.replace("/staff/login"); return; }
    if (!eventId) { router.replace("/staff/dashboard"); }
  }, [eventId, router]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  function stopCamera() {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setCameraActive(false);
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCameraActive(true);

      // Use BarcodeDetector if available (Chrome, Edge, Android WebView)
      if ("BarcodeDetector" in window) {
        // @ts-expect-error BarcodeDetector is not in TS lib yet
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        scanIntervalRef.current = setInterval(async () => {
          if (!videoRef.current) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0) {
              const value = barcodes[0].rawValue;
              if (value) {
                clearInterval(scanIntervalRef.current);
                stopCamera();
                await submitScan(value.trim());
              }
            }
          } catch { /* detection error — keep trying */ }
        }, 500);
      }
    } catch {
      setError("Could not access camera. Please enter the booking number manually.");
    }
  }

  async function submitScan(bookingNumber: string) {
    if (!bookingNumber.trim()) return;
    setScanning(true);
    setResult(null);
    setError("");
    try {
      const res = await ticketScanApi.scan(eventId, { bookingNumber: bookingNumber.trim() });
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally { setScanning(false); }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitScan(manualInput);
  }

  function handleReset() {
    setResult(null);
    setError("");
    setManualInput("");
  }

  if (!eventId) return null;

  return (
    <div className="page" style={{ maxWidth: 560, margin: "0 auto" }}>
      <div className="page__header-row">
        <div>
          <button className="btn btn--outline btn--sm" style={{ marginBottom: 12 }} onClick={() => { stopCamera(); router.push("/staff/dashboard"); }}>
            <Icon name="chevron-left" size={14} /> Back
          </button>
          <h1 className="page__title">Ticket Scanner</h1>
          <p className="page__subtitle">{eventTitle}</p>
        </div>
      </div>

      {!result && (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card__header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 className="card__title">Camera Scan</h3>
              {!cameraActive
                ? <button className="btn btn--primary btn--sm" onClick={startCamera}><Icon name="search" size={14} /> Start Camera</button>
                : <button className="btn btn--outline btn--sm" onClick={stopCamera}>Stop</button>
              }
            </div>
            <div className="card__body">
              <div style={{ position: "relative", background: "#000", borderRadius: "var(--radius)", overflow: "hidden", minHeight: 200 }}>
                <video ref={videoRef} style={{ width: "100%", display: cameraActive ? "block" : "none" }} playsInline muted />
                {!cameraActive && (
                  <div style={{ padding: "48px 0", textAlign: "center", color: "#fff" }}>
                    <Icon name="search" size={32} />
                    <p style={{ marginTop: 8, fontSize: 13 }}>Press "Start Camera" to scan a QR code</p>
                    {"BarcodeDetector" in window
                      ? <p style={{ fontSize: 11, opacity: 0.6, marginTop: 4 }}>Point camera at the QR code on the ticket receipt</p>
                      : <p style={{ fontSize: 11, color: "#f87171", marginTop: 4 }}>QR scanning not supported in this browser. Use manual entry below.</p>
                    }
                  </div>
                )}
                {cameraActive && !("BarcodeDetector" in window) && (
                  <div style={{ position: "absolute", bottom: 8, left: 0, right: 0, textAlign: "center" }}>
                    <p style={{ fontSize: 11, color: "#f87171", background: "rgba(0,0,0,.7)", display: "inline-block", padding: "4px 8px", borderRadius: 4 }}>
                      Auto-scan not supported. Use manual entry.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card__header"><h3 className="card__title">Manual Entry</h3></div>
            <div className="card__body">
              <form onSubmit={handleManualSubmit} style={{ display: "flex", gap: 10 }}>
                <input
                  className="form-input"
                  style={{ flex: 1, fontFamily: "monospace" }}
                  placeholder="e.g. UNI0000042"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value.toUpperCase())}
                />
                <button type="submit" className={`btn btn--primary ${scanning ? "btn--loading" : ""}`} disabled={scanning || !manualInput.trim()}>
                  Validate
                </button>
              </form>
            </div>
          </div>

          {error && (
            <div className="card" style={{ borderLeft: "3px solid var(--error)" }}>
              <div className="card__body" style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ color: "var(--error)", flexShrink: 0 }}><Icon name="alert-circle" size={20} /></span>
                <p style={{ fontSize: 14, color: "var(--error)" }}>{error}</p>
              </div>
            </div>
          )}
        </>
      )}

      {result && (
        <div className="card">
          <div className="card__body">
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              {result.alreadyCheckedIn ? (
                <>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>⚠️</div>
                  <p style={{ fontSize: 18, fontWeight: 700, color: "var(--warning, #d97706)" }}>Already Checked In</p>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Checked in at {fmtDateTime(result.checkedInAt)}</p>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
                  <p style={{ fontSize: 18, fontWeight: 700, color: "var(--success, #16a34a)" }}>Check-In Successful</p>
                </>
              )}
            </div>
            <div style={{ display: "grid", gap: 10, fontSize: 14 }}>
              {([
                ["Booking #", result.bookingNumber],
                ["Name", result.contactName],
                ["Email", result.contactEmail],
                ["Event", result.eventTitle],
              ] as [string, string][]).map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
                  <span style={{ fontWeight: 500 }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
              <button className="btn btn--primary" style={{ flex: 1 }} onClick={handleReset}>
                <Icon name="search" size={16} /> Scan Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StaffScanPage() {
  return (
    <Suspense fallback={null}>
      <ScanPageInner />
    </Suspense>
  );
}
