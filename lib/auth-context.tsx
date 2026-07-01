"use client";
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { authApi, clearTokens, setTokens, getAccessToken } from "./api";
import type { AuthRes } from "./types";

interface AuthUser { userId: number; username: string; fullName: string; role: string; userType: string; profileImageId?: number | null }
interface AuthCtx { user: AuthUser | null; loading: boolean; login: (u: string, p: string) => Promise<AuthUser>; logout: () => Promise<void>; refreshProfile: () => Promise<void>; }

const Ctx = createContext<AuthCtx | undefined>(undefined);

function persistUser(u: AuthUser) {
  localStorage.setItem("user", JSON.stringify(u));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfileImage = useCallback(async (base: AuthUser) => {
    try {
      const res = await authApi.getProfile();
      const updated: AuthUser = { ...base, profileImageId: res.data.profileImageId ?? null };
      persistUser(updated);
      setUser(updated);
    } catch {
      // profile fetch is best-effort — avatar just falls back to initials
    }
  }, []);

  useEffect(() => {
    try {
      const t = getAccessToken(), s = localStorage.getItem("user");
      if (t && s) {
        const u: AuthUser = JSON.parse(s);
        setUser(u);
        fetchProfileImage(u);
      }
    }
    catch { clearTokens(); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const res = await authApi.login(username, password);
    const d: AuthRes = res.data;
    setTokens(d.accessToken, d.refreshToken);
    const u: AuthUser = { userId: d.userId, username: d.username, fullName: d.fullName, role: d.role, userType: d.userType };
    persistUser(u);
    setUser(u);
    fetchProfileImage(u);
    return u;
  }, [fetchProfileImage]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    await fetchProfileImage(user);
  }, [user, fetchProfileImage]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    finally { clearTokens(); setUser(null); window.location.href = "/login"; }
  }, []);

  return <Ctx.Provider value={{ user, loading, login, logout, refreshProfile }}>{children}</Ctx.Provider>;
}

export function useAuth() { const c = useContext(Ctx); if (!c) throw new Error("useAuth must be inside AuthProvider"); return c; }
