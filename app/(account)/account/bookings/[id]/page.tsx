"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { bookingApi, publicEventApi, feedbackApi } from "@/lib/api";
import type { TransferBookingReq } from "@/lib/types";
import { buildQrPayload, downloadReceiptPdf } from "@/lib/receipt-pdf";
import type { BookingRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function BookingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const bookingId = Number(params.id);

  const [booking, setBooking] = useState<BookingRes | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [eventCompleted, setEventCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [eventStartDate, setEventStartDate] = useState<string | null>(null);
  const [refundAccountType, setRefundAccountType] = useState("BANK");
  const [refundBankName, setRefundBankName] = useState("");
  const [refundAccountHolderName, setRefundAccountHolderName] = useState("");
  const [refundAccountNumber, setRefundAccountNumber] = useState("");
  const [refundWalletId, setRefundWalletId] = useState("");
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferName, setTransferName] = useState("");
  const [transferEmail, setTransferEmail] = useState("");
  const [transferPhone, setTransferPhone] = useState("");

  useEffect(() => {
    if (!bookingId) return;
    bookingApi.getById(bookingId).then((res) => {
      const b = res.data;
      setBooking(b);
      if (b.status === "CONFIRMED") {
        QRCode.toDataURL(buildQrPayload(b), { width: 200, margin: 1, errorCorrectionLevel: "M" })
          .then(setQrDataUrl)
          .catch(() => {});
      }
      return publicEventApi.getDetail(b.eventId).then((eventRes) => {
        setEventCompleted(eventRes.data.status === "COMPLETED");
        setEventStartDate(`${eventRes.data.startDate}T${eventRes.data.startTime}`);
      }).catch(() => {});
    }).finally(() => setLoading(false));
  }, [bookingId]);

  async function handleDownload() {
    if (!qrDataUrl) return;
    setDownloading(true);
    try {
      const res = await bookingApi.getReceipt(bookingId);
      await downloadReceiptPdf(res.data, qrDataUrl);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to generate receipt", "error");
    } finally {
      setDownloading(false);
    }
  }

  const withinOneDay = eventStartDate
    ? Date.now() + 24 * 60 * 60 * 1000 > new Date(eventStartDate).getTime()
    : false;
  const isCheckedIn = !!booking?.checkedInAt;

  async function handleCancel() {
    if (!booking) return;
    const isPaid = booking.status === "CONFIRMED";
    if (isPaid && refundAccountType === "BANK" && (!refundBankName.trim() || !refundAccountHolderName.trim() || !refundAccountNumber.trim())) {
      toast("Please fill in all bank account details for the refund", "error");
      return;
    }
    if (isPaid && (refundAccountType === "ESEWA" || refundAccountType === "KHALTI") && !refundWalletId.trim()) {
      toast("Please enter your wallet ID for the refund", "error");
      return;
    }
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setCancelling(true);
    try {
      const req = {
        reason: cancelReason || undefined,
        ...(isPaid && {
          refundAccountType,
          refundBankName: refundAccountType === "BANK" ? refundBankName : undefined,
          refundAccountHolderName: refundAccountType === "BANK" ? refundAccountHolderName : undefined,
          refundAccountNumber: refundAccountType === "BANK" ? refundAccountNumber : undefined,
          refundWalletId: refundAccountType !== "BANK" ? refundWalletId : undefined,
        }),
      };
      await bookingApi.cancel(bookingId, req);
      toast("Booking cancelled. Refund will be processed by the admin.", "success");
      const res = await bookingApi.getById(bookingId);
      setBooking(res.data);
      setShowCancelForm(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to cancel booking", "error");
    } finally {
      setCancelling(false);
    }
  }

  async function handleTransfer(e: FormEvent) {
    e.preventDefault();
    if (!booking) return;
    if (!transferName.trim() || !transferEmail.trim()) {
      toast("Please fill in the new holder's name and email", "error");
      return;
    }
    setTransferLoading(true);
    try {
      const req: TransferBookingReq = { newName: transferName.trim(), newEmail: transferEmail.trim(), newPhone: transferPhone.trim() || undefined };
      await bookingApi.transfer(bookingId, req);
      toast("Booking transferred successfully. Both parties have been notified.", "success");
      const res = await bookingApi.getById(bookingId);
      setBooking(res.data);
      setShowTransferForm(false);
      setTransferName(""); setTransferEmail(""); setTransferPhone("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to transfer booking", "error");
    } finally {
      setTransferLoading(false);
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
    return (
      <div className="card">
        <div className="card__body">
          <div className="skeleton" style={{ height: 240, borderRadius: 8 }} />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="card">
        <div className="card__body">
          <div className="empty-state">
            <Icon name="alert-circle" size={40} className="empty-state__icon" />
            <p className="empty-state__text">Booking not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* Back button */}
      <div>
        <button
          className="btn btn--outline btn--sm"
          onClick={() => router.push("/my-bookings")}
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <Icon name="chevron-left" size={15} /> Back to My Bookings
        </button>
      </div>

      <div className="card">
        <div className="card__body">
          {/* Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{booking.eventTitle}</h2>
              <p style={{ color: "var(--text-secondary)", fontSize: 13, marginTop: 2 }}>
                Booking #{booking.bookingNumber}
              </p>
            </div>
            <span className={`badge ${booking.status === "CONFIRMED" ? "badge--active" : booking.status === "PENDING_PAYMENT" ? "badge--pending" : "badge--inactive"}`}>
              {booking.status.replace(/_/g, " ")}
            </span>
          </div>

          {/* Contact info */}
          <div style={{ display: "flex", gap: 24, marginBottom: 20, flexWrap: "wrap" }}>
            <div>
              <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 2 }}>Name</p>
              <p style={{ fontSize: 14, fontWeight: 500 }}>{booking.contactName}</p>
            </div>
            <div>
              <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 2 }}>Email</p>
              <p style={{ fontSize: 14 }}>{booking.contactEmail}</p>
            </div>
            {booking.contactPhone && (
              <div>
                <p style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 2 }}>Phone</p>
                <p style={{ fontSize: 14 }}>{booking.contactPhone}</p>
              </div>
            )}
          </div>

          {/* Ticket items */}
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
            {booking.items.map((item) => (
              <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--border-subtle, var(--border))" }}>
                <span style={{ fontSize: 14 }}>{item.ticketTypeNameSnapshot}</span>
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {item.quantity} × {(booking.currencyCode || "NPR")} {item.unitPrice.toFixed(2)}
                </span>
                <span style={{ fontSize: 14, fontWeight: 500, minWidth: 80, textAlign: "right" }}>
                  {(booking.currencyCode || "NPR")} {item.subtotal.toFixed(2)}
                </span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, paddingTop: 12, fontSize: 15 }}>
              <span>Total</span>
              <span>{booking.currencyCode || "NPR"} {booking.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* QR code + download — CONFIRMED only */}
          {booking.status === "CONFIRMED" && (
            <div style={{ marginTop: 24, padding: "20px", background: "var(--bg-subtle)", borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Booking QR Code" width={160} height={160} style={{ borderRadius: 6, border: "1px solid var(--border)", display: "block" }} />
                  ) : (
                    <div className="skeleton" style={{ width: 160, height: 160, borderRadius: 6 }} />
                  )}
                  <p style={{ fontSize: 11, color: "var(--text-secondary)", textAlign: "center" }}>
                    Scan at entry for verification
                  </p>
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Your Entry QR Code</p>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 14 }}>
                    Show this QR code at the event entrance. It contains your complete booking details for staff verification.
                  </p>
                  <button
                    className={`btn btn--primary btn--sm ${downloading ? "btn--loading" : ""}`}
                    disabled={downloading || !qrDataUrl}
                    onClick={handleDownload}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <Icon name="download" size={15} /> Download Receipt PDF
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Cancel */}
          {(booking.status === "PENDING_PAYMENT" || booking.status === "CONFIRMED") && (
            <div style={{ marginTop: 16 }}>
              {isCheckedIn ? (
                <p style={{ fontSize: 13, color: "var(--error)" }}>
                  This ticket has already been checked in and cannot be cancelled.
                </p>
              ) : withinOneDay ? (
                <p style={{ fontSize: 13, color: "var(--error)" }}>
                  Cancellation is not available within 24 hours of the event start time.
                </p>
              ) : !showCancelForm ? (
                <button className="btn btn--outline btn--sm" onClick={() => setShowCancelForm(true)} style={{ color: "var(--error)" }}>
                  Cancel Booking
                </button>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 480 }}>
                  <div className="form-group">
                    <label style={{ fontSize: 13 }}>Reason for cancellation (optional)</label>
                    <input type="text" className="form-input" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Why are you cancelling?" />
                  </div>
                  {booking.status === "CONFIRMED" && (
                    <div style={{ padding: "12px 14px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", borderLeft: "3px solid var(--accent)" }}>
                      <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Refund Account Details</p>
                      <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 12 }}>
                        Provide your account details so the admin can process your refund. Refunds are handled manually by our team.
                      </p>
                      <div className="form-group">
                        <label style={{ fontSize: 13 }}>Refund Method</label>
                        <select className="form-select" value={refundAccountType} onChange={(e) => setRefundAccountType(e.target.value)}>
                          <option value="BANK">Bank Transfer</option>
                          <option value="ESEWA">eSewa</option>
                          <option value="KHALTI">Khalti</option>
                        </select>
                      </div>
                      {refundAccountType === "BANK" ? (
                        <>
                          <div className="form-group">
                            <label style={{ fontSize: 13 }}>Bank Name</label>
                            <input className="form-input" value={refundBankName} onChange={(e) => setRefundBankName(e.target.value)} placeholder="e.g. NMB Bank" />
                          </div>
                          <div className="form-group">
                            <label style={{ fontSize: 13 }}>Account Holder Name</label>
                            <input className="form-input" value={refundAccountHolderName} onChange={(e) => setRefundAccountHolderName(e.target.value)} />
                          </div>
                          <div className="form-group">
                            <label style={{ fontSize: 13 }}>Account Number</label>
                            <input className="form-input" value={refundAccountNumber} onChange={(e) => setRefundAccountNumber(e.target.value)} />
                          </div>
                        </>
                      ) : (
                        <div className="form-group">
                          <label style={{ fontSize: 13 }}>{refundAccountType} Wallet ID / Phone</label>
                          <input className="form-input" value={refundWalletId} onChange={(e) => setRefundWalletId(e.target.value)} placeholder="Registered phone number or ID" />
                        </div>
                      )}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className={`btn btn--danger btn--sm ${cancelling ? "btn--loading" : ""}`} disabled={cancelling} onClick={handleCancel}>Confirm Cancel</button>
                    <button className="btn btn--outline btn--sm" onClick={() => setShowCancelForm(false)}>Keep Booking</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {booking.status === "CANCELLED" && booking.cancelledAt && (
            <p style={{ fontSize: 13, color: "var(--error)", marginTop: 12 }}>
              Cancelled on {new Date(booking.cancelledAt).toLocaleDateString()}{booking.cancelledReason ? ` — ${booking.cancelledReason}` : ""}
            </p>
          )}
        </div>
      </div>

      {/* Transfer */}
      {booking.status === "CONFIRMED" && (
        <div className="card">
          <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Transfer Ticket</h3></div>
          <div className="card__body">
            {isCheckedIn ? (
              <p style={{ fontSize: 13, color: "var(--error)" }}>
                This ticket has already been checked in and cannot be transferred.
              </p>
            ) : withinOneDay ? (
              <p style={{ fontSize: 13, color: "var(--error)" }}>
                Transfer is not available within 24 hours of the event start time.
              </p>
            ) : !showTransferForm ? (
              <div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
                  Transfer this booking to someone else. The new holder's name will appear on the ticket and both of you will receive an email confirmation.
                </p>
                <button className="btn btn--outline btn--sm" onClick={() => setShowTransferForm(true)}>
                  <Icon name="send-right" size={14} /> Transfer Ticket
                </button>
              </div>
            ) : (
              <form onSubmit={handleTransfer}>
                <div className="form-row">
                  <div className="form-group">
                    <label>New Holder Name</label>
                    <input className="form-input" value={transferName} onChange={(e) => setTransferName(e.target.value)} placeholder="Full name" required />
                  </div>
                  <div className="form-group">
                    <label>New Holder Email</label>
                    <input className="form-input" type="email" value={transferEmail} onChange={(e) => setTransferEmail(e.target.value)} placeholder="email@example.com" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>New Holder Phone (optional)</label>
                  <input className="form-input" value={transferPhone} onChange={(e) => setTransferPhone(e.target.value)} placeholder="+977..." />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="submit" className={`btn btn--primary btn--sm ${transferLoading ? "btn--loading" : ""}`} disabled={transferLoading}>Confirm Transfer</button>
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setShowTransferForm(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Feedback */}
      {booking.status === "CONFIRMED" && eventCompleted && !feedbackSent && (
        <div className="card">
          <div className="card__header"><h3 style={{ fontSize: 15, fontWeight: 600 }}>Rate this event</h3></div>
          <div className="card__body">
            <form onSubmit={handleFeedbackSubmit}>
              <div className="form-group">
                <label>Rating</label>
                <div style={{ display: "flex", gap: 4 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setRating(n)}
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: n <= rating ? "var(--accent)" : "var(--text-tertiary)" }}>
                      <Icon name="star" size={22} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Comment (optional)</label>
                <textarea className="form-input" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share your experience..." />
              </div>
              <button type="submit" className={`btn btn--primary ${submittingFeedback ? "btn--loading" : ""}`} disabled={submittingFeedback}>
                Submit Feedback
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
