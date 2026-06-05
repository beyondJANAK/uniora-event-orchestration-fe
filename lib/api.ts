import type {
  GlobalApiReq,
  GlobalApiRes,
  AuthRes,
  UserRes,
  OrganizerVerificationRes,
  PaginatedResponse,
  SearchFilter,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const AUTH_BASE = "/auth/api/v1";
const ADMIN_BASE = "/auth/api/v1/admin";

// ── Token helpers ──

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refreshToken");
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem("accessToken", access);
  localStorage.setItem("refreshToken", refresh);
}

export function clearTokens() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

// ── Refresh lock ──

let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (t: string) => void;
  reject: (e: Error) => void;
}> = [];

function drainQueue(err: Error | null, token: string | null) {
  refreshQueue.forEach(({ resolve, reject }) =>
    err ? reject(err) : resolve(token!)
  );
  refreshQueue = [];
}

async function refreshAccessToken(): Promise<string> {
  const rt = getRefreshToken();
  if (!rt) {
    clearTokens();
    window.location.href = "/login";
    throw new Error("No refresh token");
  }

  const res = await fetch(`${BASE_URL}${AUTH_BASE}/refresh-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { refreshToken: rt } }),
  });

  if (!res.ok) {
    clearTokens();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  const json: GlobalApiRes<AuthRes> = await res.json();
  setTokens(json.data.accessToken, json.data.refreshToken);
  return json.data.accessToken;
}

// ── Core fetch ──

interface FetchOpts {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function api<T>(path: string, opts: FetchOpts = {}): Promise<GlobalApiRes<T>> {
  const { method = "GET", body, auth = true } = opts;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const tk = getAccessToken();
    if (tk) headers["Authorization"] = `Bearer ${tk}`;
  }

  let res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // 401 → try refresh once
  if (res.status === 401 && auth) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const newTk = await refreshAccessToken();
        drainQueue(null, newTk);
        headers["Authorization"] = `Bearer ${newTk}`;
        res = await fetch(`${BASE_URL}${path}`, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
        });
      } catch (err) {
        drainQueue(err as Error, null);
        throw err;
      } finally {
        isRefreshing = false;
      }
    } else {
      const newTk = await new Promise<string>((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      });
      headers["Authorization"] = `Bearer ${newTk}`;
      res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.message || `Request failed (${res.status})`);
  }

  return res.json();
}

// ════════════════════════════════════════
//  Auth API (public endpoints)
// ════════════════════════════════════════

export const authApi = {
  login: (username: string, password: string) =>
    api<AuthRes>(`${AUTH_BASE}/login`, {
      method: "POST",
      body: { data: { username, password } },
      auth: false,
    }),

  register: (data: {
    username: string;
    email: string;
    password: string;
    fullName: string;
    phoneNumber?: string;
    userType?: string;
  }) =>
    api<number>(`${AUTH_BASE}/register`, {
      method: "POST",
      body: { data },
      auth: true,
    }),

  logout: (refreshToken?: string) =>
    api<string>(`${AUTH_BASE}/logout`, {
      method: "POST",
      body: refreshToken ? { refreshToken } : undefined,
      auth: true,
    }),

  changePassword: (data: {
    password: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    api<boolean>(`${AUTH_BASE}/change-password`, {
      method: "POST",
      body: { data },
      auth: true,
    }),
};

// ════════════════════════════════════════
//  Admin API (protected endpoints)
// ════════════════════════════════════════

export const adminApi = {
  // ── Users ──

  getUsers: (filter: SearchFilter = {}) =>
    api<UserRes[] | PaginatedResponse<UserRes>>(`${ADMIN_BASE}/users`, {
      method: "GET",
      body: {
        data: {
          searchValue: filter.searchValue || "",
          page: filter.page || 1,
          size: filter.size || 10,
          fromDate: filter.fromDate || null,
          toDate: filter.toDate || null,
        },
      },
    }),

  getUser: (id: number) =>
    api<UserRes>(`${ADMIN_BASE}/users/${id}`),

  changeRole: (id: number, role: string) =>
    api<string>(`${ADMIN_BASE}/users/${id}/change-role`, {
      method: "PATCH",
      body: { role },
    }),

  toggleStatus: (id: number, enabled: boolean) =>
    api<string>(`${ADMIN_BASE}/users/${id}/toggle-status`, {
      method: "PATCH",
      body: { enabled },
    }),

  deleteUser: (id: number) =>
    api<string>(`${ADMIN_BASE}/users/${id}`, { method: "DELETE" }),

  resetPassword: (id: number, password: string) =>
    api<string>(`${ADMIN_BASE}/users/${id}/reset-password`, {
      method: "PATCH",
      body: { password },
    }),

  // ── Organizer verification ──

  getPendingOrganizers: (filter: SearchFilter = {}) =>
    api<OrganizerVerificationRes[] | PaginatedResponse<OrganizerVerificationRes>>(
      `${ADMIN_BASE}/organizers/pending`,
      {
        method: "GET",
        body: {
          data: {
            searchValue: filter.searchValue || "",
            page: filter.page || 1,
            size: filter.size || 10,
          },
        },
      }
    ),

  getVerificationDetails: (id: number) =>
    api<OrganizerVerificationRes>(
      `${ADMIN_BASE}/organizers/${id}/verification`
    ),

  approveOrganizer: (id: number, note?: string) =>
    api<string>(`${ADMIN_BASE}/organizers/${id}/approve`, {
      method: "PATCH",
      body: { note: note || "" },
    }),

  rejectOrganizer: (id: number, note: string) =>
    api<string>(`${ADMIN_BASE}/organizers/${id}/reject`, {
      method: "PATCH",
      body: { note },
    }),
};
