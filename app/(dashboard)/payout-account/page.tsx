"use client";
import { useState, useEffect, type FormEvent } from "react";
import { organizerRevenueApi } from "@/lib/api";
import type { PayoutMethodType, PayoutRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function PayoutAccountPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [payoutHistory, setPayoutHistory] = useState<PayoutRes[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [form, setForm] = useState({
    payoutMethod: "BANK" as PayoutMethodType,
    bankName: "",
    accountHolderName: "",
    accountNumber: "",
    walletId: "",
  });

  useEffect(() => {
    organizerRevenueApi.getPayoutAccount()
      .then((res) => setForm({
        payoutMethod: res.data.payoutMethod || "BANK",
        bankName: res.data.bankName || "",
        accountHolderName: res.data.accountHolderName || "",
        accountNumber: res.data.accountNumber || "",
        walletId: res.data.walletId || "",
      }))
      .catch(() => {})
      .finally(() => setLoading(false));

    organizerRevenueApi.getPayoutHistory()
      .then((res) => setPayoutHistory(res.data))
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await organizerRevenueApi.savePayoutAccount(form);
      toast("Payout account saved", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Payout Account</h1>
        <p className="page__subtitle">Where Uniora sends your net earnings after platform commission</p>
      </div>

      <div className="card" style={{ maxWidth: 520, marginBottom: 24 }}>
        <div className="card__header">
          <h2 className="card__title">Payment Details</h2>
        </div>
        <div className="card__body">
          {loading ? <div className="skeleton" style={{ height: 200 }} /> : (
            <form onSubmit={handleSubmit} style={{ maxWidth: 400 }}>
              <div className="form-group">
                <label>Payout Method</label>
                <select className="form-select" value={form.payoutMethod}
                  onChange={(e) => setForm({ ...form, payoutMethod: e.target.value as PayoutMethodType })}>
                  <option value="BANK">Bank Transfer</option>
                  <option value="ESEWA">eSewa</option>
                  <option value="KHALTI">Khalti</option>
                </select>
              </div>
              {form.payoutMethod === "BANK" ? (
                <>
                  <div className="form-group">
                    <label>Bank Name</label>
                    <input type="text" className="form-input" value={form.bankName}
                      onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                      placeholder="e.g. Nepal Investment Bank" />
                  </div>
                  <div className="form-group">
                    <label>Account Holder Name</label>
                    <input type="text" className="form-input" value={form.accountHolderName}
                      onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
                      placeholder="Full name on the account" />
                  </div>
                  <div className="form-group">
                    <label>Account Number</label>
                    <input type="text" className="form-input" value={form.accountNumber}
                      onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                      placeholder="Bank account number" />
                  </div>
                </>
              ) : (
                <div className="form-group">
                  <label>{form.payoutMethod === "ESEWA" ? "eSewa" : "Khalti"} ID / Phone</label>
                  <input type="text" className="form-input" value={form.walletId}
                    onChange={(e) => setForm({ ...form, walletId: e.target.value })}
                    placeholder="Registered phone number" />
                </div>
              )}
              <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginBottom: 16, lineHeight: 1.6 }}>
                Uniora collects all online payments centrally and pays out your net earnings (after platform commission) to this account periodically.
              </p>
              <button type="submit" className={`btn btn--primary ${saving ? "btn--loading" : ""}`} disabled={saving}>
                <Icon name="wallet" size={16} /> Save Payout Account
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <h2 className="card__title">Payout History</h2>
        </div>
        <div className="card__body" style={{ padding: 0 }}>
          {historyLoading ? (
            <div className="skeleton" style={{ height: 80, margin: 16 }} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Bookings</th>
                    <th>Reference / Note</th>
                  </tr>
                </thead>
                <tbody>
                  {payoutHistory.length === 0 ? (
                    <tr>
                      <td colSpan={4}>
                        <div className="empty-state">
                          <Icon name="wallet" size={36} className="empty-state__icon" />
                          <p className="empty-state__text">No payouts received yet</p>
                        </div>
                      </td>
                    </tr>
                  ) : payoutHistory.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontSize: 13 }}>
                        {new Date(p.paidAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td style={{ fontWeight: 600 }}>NPR {p.amount.toFixed(2)}</td>
                      <td style={{ fontSize: 13 }}>{p.bookingCount}</td>
                      <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{p.note || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
