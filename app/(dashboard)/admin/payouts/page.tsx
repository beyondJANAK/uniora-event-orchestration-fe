"use client";

import { useState, useEffect, type FormEvent } from "react";
import { adminApi, adminBookingApi } from "@/lib/api";
import type { DropdownRes, OrganizerEarningsRes, PlatformSettingRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function AdminPayoutsPage() {
  const { toast } = useToast();

  const [settings, setSettings] = useState<PlatformSettingRes | null>(null);
  const [commissionInput, setCommissionInput] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const [organizers, setOrganizers] = useState<DropdownRes[]>([]);
  const [selectedOrganizerId, setSelectedOrganizerId] = useState<number | null>(null);
  const [earnings, setEarnings] = useState<OrganizerEarningsRes | null>(null);
  const [loadingEarnings, setLoadingEarnings] = useState(false);
  const [payoutNote, setPayoutNote] = useState("");
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    adminBookingApi.getPlatformSettings().then((res) => {
      setSettings(res.data);
      setCommissionInput(String(res.data.commissionPercentage));
    }).catch(() => {});
    adminApi.getUsersDropdown({ userType: "EVENT_ORGANIZER", size: 200 }).then((res) => setOrganizers(res.data.content || [])).catch(() => {});
  }, []);

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminBookingApi.updatePlatformSettings({ commissionPercentage: Number(commissionInput) });
      setSettings(res.data);
      toast("Platform commission updated", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setSavingSettings(false); }
  }

  async function loadEarnings(organizerId: number) {
    setSelectedOrganizerId(organizerId);
    setLoadingEarnings(true);
    try {
      const res = await adminBookingApi.getOrganizerEarnings(organizerId);
      setEarnings(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to load earnings", "error");
    } finally { setLoadingEarnings(false); }
  }

  async function handleRecordPayout() {
    if (!selectedOrganizerId) return;
    setRecording(true);
    try {
      await adminBookingApi.recordPayout(selectedOrganizerId, { note: payoutNote || undefined });
      toast("Payout recorded", "success");
      setPayoutNote("");
      loadEarnings(selectedOrganizerId);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setRecording(false); }
  }

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Payouts</h1>
        <p className="page__subtitle">Platform commission and organizer payout settlement</p>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card__header"><h2 className="card__title">Platform Commission</h2></div>
        <div className="card__body">
          {settings === null ? <div className="skeleton" style={{ height: 60 }} /> : (
            <form onSubmit={handleSaveSettings} style={{ display: "flex", gap: 12, alignItems: "flex-end", maxWidth: 400 }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label>Commission Percentage (%)</label>
                <input type="number" step="0.01" min="0" max="100" className="form-input" value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)} />
              </div>
              <button type="submit" className={`btn btn--primary ${savingSettings ? "btn--loading" : ""}`} disabled={savingSettings}>Save</button>
            </form>
          )}
          <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 12 }}>
            Applied to every booking at confirmation time. Existing confirmed bookings keep the rate that was active when they were paid.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card__header"><h2 className="card__title">Organizer Earnings &amp; Payouts</h2></div>
        <div className="card__body">
          <div className="form-group" style={{ maxWidth: 360 }}>
            <label>Select Organizer</label>
            <select className="form-select" value={selectedOrganizerId ?? ""} onChange={(e) => e.target.value && loadEarnings(Number(e.target.value))}>
              <option value="">Choose an organizer…</option>
              {organizers.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>

          {loadingEarnings ? (
            <div className="skeleton" style={{ height: 120 }} />
          ) : earnings && (
            <>
              {/* Payout Account */}
              <div style={{ marginTop: 16, padding: "12px 16px", background: "var(--bg-subtle)", borderRadius: "var(--radius-sm)", marginBottom: 16 }}>
                <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Organizer Payout Account</p>
                {!earnings.payoutAccount ? (
                  <p style={{ fontSize: 13, color: "var(--error)" }}>No payout account set up. The organizer must add their payout account details before a payout can be processed.</p>
                ) : (
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", display: "flex", flexWrap: "wrap", gap: "6px 24px" }}>
                    <span><strong>Method:</strong> {earnings.payoutAccount.payoutMethod}</span>
                    {earnings.payoutAccount.bankName && <span><strong>Bank:</strong> {earnings.payoutAccount.bankName}</span>}
                    {earnings.payoutAccount.accountHolderName && <span><strong>Holder:</strong> {earnings.payoutAccount.accountHolderName}</span>}
                    {earnings.payoutAccount.accountNumber && <span><strong>Account:</strong> {earnings.payoutAccount.accountNumber}</span>}
                    {earnings.payoutAccount.walletId && <span><strong>Wallet ID:</strong> {earnings.payoutAccount.walletId}</span>}
                  </div>
                )}
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-card__label">Pending Payout (Completed Events)</div>
                  <div className="stat-card__value">NPR {earnings.pendingAmount.toFixed(2)}</div>
                  <div className="stat-card__sub">{earnings.pendingBookingCount} confirmed booking(s)</div>
                </div>
              </div>

              {earnings.hasUncompletedEvents && (
                <p style={{ fontSize: 13, color: "var(--warning, #d97706)", marginTop: 10 }}>
                  Some bookings belong to events that have not yet completed. Only earnings from completed events are eligible for payout.
                </p>
              )}

              {earnings.pendingAmount > 0 && earnings.payoutAccount && (
                <div style={{ display: "flex", gap: 12, alignItems: "flex-end", marginTop: 16, maxWidth: 480 }}>
                  <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                    <label>Reference / Note (optional)</label>
                    <input type="text" className="form-input" value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} placeholder="e.g. bank transfer ref # or txn ID" />
                  </div>
                  <button className={`btn btn--success ${recording ? "btn--loading" : ""}`} disabled={recording} onClick={handleRecordPayout}>
                    <Icon name="wallet" size={16} /> Record Payout
                  </button>
                </div>
              )}

              <div className="table-wrap" style={{ marginTop: 20 }}>
                <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Payout History</p>
                <table className="table">
                  <thead><tr><th>Date</th><th>Amount</th><th>Bookings</th><th>Note / Reference</th></tr></thead>
                  <tbody>
                    {earnings.payoutHistory.length === 0 ? (
                      <tr><td colSpan={4}><div className="empty-state"><p className="empty-state__text">No payouts recorded yet</p></div></td></tr>
                    ) : earnings.payoutHistory.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontSize: 13 }}>{new Date(p.paidAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</td>
                        <td style={{ fontWeight: 500 }}>NPR {p.amount.toFixed(2)}</td>
                        <td style={{ fontSize: 13 }}>{p.bookingCount}</td>
                        <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{p.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
