"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { publicEventApi, authApi, bookingApi } from "@/lib/api";
import type { PublicEventDetailRes, BookingItemReq, PaymentGatewayType } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const eventId = Number(params.id);

  const [event, setEvent] = useState<PublicEventDetailRes | null>(null);
  const [items, setItems] = useState<BookingItemReq[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [gateway, setGateway] = useState<PaymentGatewayType>("ESEWA");
  const [form, setForm] = useState({ contactName: "", contactEmail: "", contactPhone: "" });

  useEffect(() => {
    if (!eventId) return;
    const raw = sessionStorage.getItem(`checkout:${eventId}`);
    if (!raw) {
      router.replace(`/events/${eventId}`);
      return;
    }
    setItems(JSON.parse(raw));

    publicEventApi.getDetail(eventId).then((res) => setEvent(res.data)).catch(() => {});
    authApi.getProfile().then((res) => setForm((f) => ({ ...f, contactName: res.data.fullName, contactEmail: res.data.email, contactPhone: res.data.phoneNumber || "" })))
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  if (loading || !event) {
    return <div className="section"><div className="skeleton" style={{ height: 260, borderRadius: 8 }} /></div>;
  }

  const lines = items.map((item) => {
    const ticket = event.tickets.find((t) => t.id === item.ticketTypeId);
    return { ...item, name: ticket?.name || "Ticket", price: ticket?.price || 0, subtotal: (ticket?.price || 0) * item.quantity };
  });
  const total = lines.reduce((sum, l) => sum + l.subtotal, 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const booking = await bookingApi.create({ eventId, items, ...form });
      sessionStorage.removeItem(`checkout:${eventId}`);

      if (booking.data.status === "CONFIRMED") {
        router.push(`/bookings/${booking.data.id}/result`);
        return;
      }

      const init = await bookingApi.initiatePayment(booking.data.id, { gateway });
      if (gateway === "ESEWA" && init.data.formUrl && init.data.formFields) {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = init.data.formUrl;
        Object.entries(init.data.formFields).forEach(([key, value]) => {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = key;
          input.value = value;
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
      } else if (init.data.paymentUrl) {
        window.location.href = init.data.paymentUrl;
      } else {
        throw new Error("Payment provider did not return a redirect");
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Checkout failed", "error");
      setSubmitting(false);
    }
  }

  return (
    <div className="section" style={{ maxWidth: 720, margin: "0 auto" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Checkout</h1>
      <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>{event.title}</p>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card__body">
          {lines.map((l) => (
            <div key={l.ticketTypeId} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0" }}>
              <span>{l.name} × {l.quantity}</span>
              <span>{event.currencyCode || ""} {l.subtotal.toFixed(2)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, paddingTop: 12, borderTop: "1px solid var(--border)", marginTop: 8 }}>
            <span>Total</span>
            <span>{total === 0 ? "Free" : `${event.currencyCode || ""} ${total.toFixed(2)}`}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card">
        <div className="card__body">
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" className="form-input" required value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" className="form-input" required value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Phone (optional)</label>
            <input type="tel" className="form-input" value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </div>

          {total > 0 && (
            <div className="form-group">
              <label>Payment method</label>
              <div style={{ display: "flex", gap: 12 }}>
                <button type="button" className={`btn ${gateway === "ESEWA" ? "btn--primary" : "btn--outline"}`} onClick={() => setGateway("ESEWA")}>eSewa</button>
                <button type="button" className={`btn ${gateway === "KHALTI" ? "btn--primary" : "btn--outline"}`} onClick={() => setGateway("KHALTI")}>Khalti</button>
              </div>
            </div>
          )}

          <button type="submit" className={`btn btn--accent btn--block ${submitting ? "btn--loading" : ""}`} disabled={submitting}>
            <Icon name="wallet" size={16} /> {total === 0 ? "Confirm Free Booking" : "Pay Now"}
          </button>
        </div>
      </form>
    </div>
  );
}
