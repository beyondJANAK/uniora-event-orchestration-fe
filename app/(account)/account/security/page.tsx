"use client";
import { useState, type FormEvent } from "react";
import { authApi } from "@/lib/api";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";

export default function AccountSecurityPage() {
  const { toast } = useToast();
  const [pwLoading, setPwLoading] = useState(false);
  const [pwForm, setPwForm] = useState({ password: "", newPassword: "", confirmPassword: "" });

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) { toast("Min 6 characters", "error"); return; }
    if (pwForm.newPassword !== pwForm.confirmPassword) { toast("Passwords don't match", "error"); return; }
    setPwLoading(true);
    try {
      await authApi.changePassword(pwForm);
      toast("Password changed", "success");
      setPwForm({ password: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <div className="card">
      <div className="card__header"><h2 className="card__title">Change Password</h2></div>
      <div className="card__body">
        <form onSubmit={handlePasswordSubmit} style={{ maxWidth: 400 }}>
          <div className="form-group">
            <label>Current Password</label>
            <input type="password" className="form-input"
              value={pwForm.password} onChange={(e) => setPwForm({ ...pwForm, password: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input type="password" className="form-input"
              value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required minLength={6} />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input type="password" className="form-input"
              value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required />
          </div>
          <button type="submit" className={`btn btn--primary ${pwLoading ? "btn--loading" : ""}`}
            disabled={pwLoading || !pwForm.password || !pwForm.newPassword || !pwForm.confirmPassword}>
            <Icon name="lock" size={16} /> Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
