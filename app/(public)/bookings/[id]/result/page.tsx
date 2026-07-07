"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { bookingApi } from "@/lib/api";
import { buildQrPayload, downloadReceiptPdf } from "@/lib/receipt-pdf";
import type { BookingRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function BookingResultPage() {
  const params = useParams();
  const { toast } = useToast();
  const bookingId = Number(params.id);
  const [booking, setBooking] = useState<BookingRes | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!bookingId) return;
    bookingApi.getById(bookingId).then((res) => setBooking(res.data)).finally(() => setLoading(false));
  }, [bookingId]);

  async function handleDownload() {
    if (!booking) return;
    setDownloading(true);
    try {
      const qrDataUrl = await QRCode.toDataURL(buildQrPayload(booking), { width: 200, margin: 1, errorCorrectionLevel: "M" });
      const res = await bookingApi.getReceipt(bookingId);
      await downloadReceiptPdf(res.data, qrDataUrl);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to generate receipt", "error");
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return <div className="section"><div className="skeleton" style={{ height: 220, borderRadius: 8 }} /></div>;
  }

  if (!booking) {
    return (
      <div className="section empty-state">
        <Icon name="alert-circle" size={40} className="empty-state__icon" />
        <p className="empty-state__text">Booking not found</p>
      </div>
    );
  }

  const confirmed = booking.status === "CONFIRMED";

  return (
    <div className="section" style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
      <Icon name={confirmed ? "check" : "alert-circle"} size={48} />
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: "16px 0 8px" }}>
        {confirmed ? "Booking Confirmed!" : booking.status === "PENDING_PAYMENT" ? "Payment Pending" : "Payment Failed"}
      </h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>
        {confirmed
          ? `Your booking ${booking.bookingNumber} for ${booking.eventTitle} is confirmed.`
          : booking.latestPayment?.failureReason || "We couldn't confirm your payment. Please try again."}
      </p>

      <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
        {confirmed && (
          <button className={`btn btn--primary ${downloading ? "btn--loading" : ""}`} disabled={downloading} onClick={handleDownload}>
            <Icon name="download" size={16} /> Download Receipt
          </button>
        )}
        {!confirmed && booking.status === "PENDING_PAYMENT" && (
          <Link href={`/events/${booking.eventId}`} className="btn btn--outline">Try Again</Link>
        )}
        <Link href="/account/bookings" className="btn btn--outline">View My Bookings</Link>
      </div>
    </div>
  );
}
