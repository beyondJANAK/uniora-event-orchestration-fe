"use client";

import {
  createContext, useContext, useState, useEffect, useCallback,
  type ReactNode,
} from "react";
import { authApi, clearTokens, setTokens, getAccessToken } from "./api";
import type { AuthRes } from "./types";

interface AuthUser {
  userId: number;
  username: string;
  fullName: string;
  role: string;
  userType: string;
}

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (roles: string[]) => boolean;
}

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const token = getAccessToken();
      const stored = localStorage.getItem("user");
      if (token && stored) setUser(JSON.parse(stored));
    } catch { clearTokens(); }
    finally { setLoading(false); }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const res = await authApi.login(username, password);
    const d: AuthRes = res.data;
    setTokens(d.accessToken, d.refreshToken);
    const u: AuthUser = {
      userId: d.userId, username: d.username, fullName: d.fullName,
      role: d.role, userType: d.userType,
    };
    localStorage.setItem("user", JSON.stringify(u));
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    try {
      const rt = localStorage.getItem("refreshToken");
      await authApi.logout(rt || undefined);
    } catch { /* ignore */ }
    finally { clearTokens(); setUser(null); window.location.href = "/login"; }
  }, []);

  const hasRole = useCallback(
    (roles: string[]) =>
      !!user && roles.some((r) => r.toLowerCase() === user.role?.toLowerCase()),
    [user]
  );

  return (
    <Ctx.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be inside AuthProvider");
  return c;
}
