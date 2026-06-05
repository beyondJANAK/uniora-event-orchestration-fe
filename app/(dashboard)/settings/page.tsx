"use client";

import { useState, type FormEvent } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ password: "", newPassword: "", confirmPassword: "" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (form.newPassword.length < 8) { toast("Min 8 characters", "error"); return; }
    if (form.newPassword !== form.confirmPassword) { toast("Passwords don't match", "error"); return; }
    setLoading(true);
    try {
      await authApi.changePassword(form);
      toast("Password changed", "success");
      setForm({ password: "", newPassword: "", confirmPassword: "" });
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <div className="page">
      <div className="page__header">
        <h1 className="page__title">Settings</h1>
        <p className="page__subtitle">Manage your account</p>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card__header"><h2 className="card__title">Profile</h2></div>
        <div className="card__body">
          <div style={{ display: "grid", gap: 16, maxWidth: 480 }}>
            {([
              ["Full Name", user?.fullName],
              ["Username", `@${user?.username}`],
              ["Role", user?.role],
              ["User Type", user?.userType],
            ] as [string, string | undefined][]).map(([l, v]) => (
              <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                <span style={{ color: "var(--text-tertiary)" }}>{l}</span>
                <span style={{ fontWeight: 500 }}>{v || "—"}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__header"><h2 className="card__title">Change Password</h2></div>
        <div className="card__body">
          <form onSubmit={handleSubmit} style={{ maxWidth: 400 }}>
            <div className="form-group">
              <label>Current Password</label>
              <input type="password" className="form-input" placeholder="Enter current password"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input type="password" className="form-input" placeholder="Min 8 characters"
                value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required minLength={8} />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input type="password" className="form-input" placeholder="Re-enter new password"
                value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required />
            </div>
            <button type="submit" className={`btn btn--primary ${loading ? "btn--loading" : ""}`}
              disabled={loading || !form.password || !form.newPassword || !form.confirmPassword}>
              <Icon name="lock" size={16} /> Update Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
