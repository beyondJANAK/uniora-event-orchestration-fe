"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { bookingApi, publicEventApi, feedbackApi } from "@/lib/api";
import { downloadReceiptPdf } from "@/lib/receipt-pdf";
import type { BookingRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function BookingDetailPage() {
  const params = useParams();
  const { toast } = useToast();
  const bookingId = Number(params.id);

  const [booking, setBooking] = useState<BookingRes | null>(null);
  const [eventCompleted, setEventCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    if (!bookingId) return;
    bookingApi.getById(bookingId).then((res) => {
      setBooking(res.data);
      return publicEventApi.getDetail(res.data.eventId).then((eventRes) => {
        setEventCompleted(eventRes.data.status === "COMPLETED");
      }).catch(() => {});
    }).finally(() => setLoading(false));
  }, [bookingId]);

  async function handleDownload() {
    setDownloading(true);
    try {
      const res = await bookingApi.getReceipt(bookingId);
      downloadReceiptPdf(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to generate receipt", "error");
    } finally {
      setDownloading(false);
    }
  }

  async function handleFeedbackSubmit(e: FormEvent) {
    e.preventDefault();
    if (!booking) return;
    setSubmittingFeedback(true);
    try {
      await feedbackApi.submit(booking.eventId, { rating, comment: comment || undefined });
      setFeedbackSent(true);
      toast("Thanks for your feedback!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to submit feedback", "error");
    } finally {
      setSubmittingFeedback(false);
    }
  }

  if (loading) {
    return <div className="card"><div className="card__body"><div className="skeleton" style={{ height: 240, borderRadius: 8 }} /></div></div>;
  }

  if (!booking) {
    return (
      <div className="card"><div className="card__body">
        <div className="empty-state"><Icon name="alert-circle" size={40} className="empty-state__icon" /><p className="empty-state__text">Booking not found</p></div>
      </div></div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div className="card">
        <div className="card__body">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{booking.eventTitle}</h2>
              <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>Booking {booking.bookingNumber}</p>
            </div>
            <span className={`badge ${booking.status === "CONFIRMED" ? "badge--active" : "badge--inactive"}`}>{booking.status.replace("_", " ")}</span>
          </div>

          {booking.items.map((item) => (
            <div key={item.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <span>{item.ticketTypeNameSnapshot} × {item.quantity}</span>
              <span>{item.subtotal.toFixed(2)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, paddingTop: 10, borderTop: "1px solid var(--border)", marginTop: 8 }}>
            <span>Total</span>
            <span>{booking.currencyCode || ""} {booking.totalAmount.toFixed(2)}</span>
          </div>

          {booking.status === "CONFIRMED" && (
            <button className={`btn btn--primary ${downloading ? "btn--loading" : ""}`} disabled={downloading} onClick={handleDownload} style={{ marginTop: 16 }}>
              <Icon name="download" size={16} /> Download Receipt
            </button>
          )}
        </div>
      </div>

      {booking.status === "CONFIRMED" && eventCompleted && !feedbackSent && (
        <div className="card">
          <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Rate this event</h3></div>
          <div className="card__body">
            <form onSubmit={handleFeedbackSubmit}>
              <div className="form-group">
                <label>Rating</label>
                <div style={{ display: "flex", gap: 4 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setRating(n)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: n <= rating ? "var(--accent)" : "var(--text-tertiary)" }}>
                      <Icon name="star" size={22} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Comment (optional)</label>
                <textarea className="form-input" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share your experience..." />
              </div>
              <button type="submit" className={`btn btn--primary ${submittingFeedback ? "btn--loading" : ""}`} disabled={submittingFeedback}>Submit Feedback</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
