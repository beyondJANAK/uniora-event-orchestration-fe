"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import jsQR from "jsqr";
import { ticketScanApi, getStaffIdentity } from "@/lib/api";
import type { ScanTicketRes } from "@/lib/types";
import Icon from "@/components/icon";
import Modal from "@/components/modal";
import { Suspense } from "react";

function fmtDateTime(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

// The ticket QR encodes the full receipt as JSON (see lib/receipt-pdf.ts buildQrPayload),
// not a bare booking number. Only bookingNumber is sent to /scan, but the rest is shown in
// the confirm dialog so the gatekeeper can see which event/ticket/seat count before confirming.
interface QrTicketLine { type: string; qty: number; unitPrice: number; subtotal: number }
interface QrPayload {
  bookingNumber: string;
  event?: string;
  status?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  totalAmount?: number;
  currency?: string;
  tickets?: QrTicketLine[];
}

function parseQrPayload(raw: string): QrPayload {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.bookingNumber === "string") return parsed as QrPayload;
  } catch { /* not JSON - treat as a bare booking number (e.g. manual entry) */ }
  return { bookingNumber: raw };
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
  const [pendingScan, setPendingScan] = useState<QrPayload | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanFrameRef = useRef<number>(0);
  const decodingRef = useRef(false);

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
    if (scanFrameRef.current) cancelAnimationFrame(scanFrameRef.current);
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setCameraActive(false);
  }

  function decodeLoop() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      scanFrameRef.current = requestAnimationFrame(decodeLoop);
      return;
    }
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) { scanFrameRef.current = requestAnimationFrame(decodeLoop); return; }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: "dontInvert" });
    if (code && code.data && !decodingRef.current) {
      decodingRef.current = true;
      // Pause scanning while the operator confirms - prevents re-triggering on the
      // same physical ticket while it's still in front of the camera.
      stopCamera();
      setPendingScan(parseQrPayload(code.data.trim()));
      return;
    }
    scanFrameRef.current = requestAnimationFrame(decodeLoop);
  }

  async function startCamera() {
    try {
      decodingRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCameraActive(true);
      scanFrameRef.current = requestAnimationFrame(decodeLoop);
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

  function confirmPendingCheckIn() {
    const bookingNumber = pendingScan?.bookingNumber;
    setPendingScan(null);
    decodingRef.current = false;
    if (bookingNumber) submitScan(bookingNumber);
  }

  function cancelPendingCheckIn() {
    setPendingScan(null);
    decodingRef.current = false;
    startCamera();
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
                <canvas ref={canvasRef} style={{ display: "none" }} />
                {!cameraActive && (
                  <div style={{ padding: "48px 0", textAlign: "center", color: "#fff" }}>
                    <Icon name="search" size={32} />
                    <p style={{ marginTop: 8, fontSize: 13 }}>Press &quot;Start Camera&quot; to scan a QR code</p>
                    <p style={{ fontSize: 11, opacity: 0.6, marginTop: 4 }}>Point camera at the QR code on the ticket receipt</p>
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

      <Modal open={!!pendingScan} onClose={cancelPendingCheckIn} title="Confirm Check-In" width="420px">
        {pendingScan && (
          <>
            <div style={{ display: "grid", gap: 10, fontSize: 14, marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-tertiary)" }}>Booking #</span>
                <span style={{ fontWeight: 600, fontFamily: "monospace" }}>{pendingScan.bookingNumber}</span>
              </div>
              {pendingScan.event && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-tertiary)" }}>Event</span>
                  <span style={{ fontWeight: 500 }}>{pendingScan.event}</span>
                </div>
              )}
              {pendingScan.contactName && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-tertiary)" }}>Attendee</span>
                  <span style={{ fontWeight: 500 }}>{pendingScan.contactName}</span>
                </div>
              )}
              {pendingScan.status && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-tertiary)" }}>Status</span>
                  <span style={{ fontWeight: 500 }}>{pendingScan.status}</span>
                </div>
              )}
              {pendingScan.tickets && pendingScan.tickets.length > 0 && (
                <div>
                  <div style={{ color: "var(--text-tertiary)", marginBottom: 6 }}>
                    Tickets ({pendingScan.tickets.reduce((sum, t) => sum + t.qty, 0)} seat{pendingScan.tickets.reduce((sum, t) => sum + t.qty, 0) === 1 ? "" : "s"})
                  </div>
                  <div style={{ display: "grid", gap: 4, background: "var(--bg-subtle)", borderRadius: "var(--radius)", padding: 10 }}>
                    {pendingScan.tickets.map((t, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                        <span>{t.type}</span>
                        <span style={{ fontWeight: 500 }}>× {t.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {typeof pendingScan.totalAmount === "number" && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-tertiary)" }}>Total Paid</span>
                  <span style={{ fontWeight: 600 }}>{pendingScan.currency ?? "NPR"} {pendingScan.totalAmount}</span>
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn--outline" style={{ flex: 1 }} onClick={cancelPendingCheckIn}>Cancel</button>
              <button className="btn btn--primary" style={{ flex: 1 }} onClick={confirmPendingCheckIn}>Confirm Check-In</button>
            </div>
          </>
        )}
      </Modal>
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
