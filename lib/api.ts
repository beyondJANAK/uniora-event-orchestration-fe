import type {
  GlobalApiReq, GlobalApiRes, PaginatedRes,
  AuthRes, UserRes, OrganizerVerificationRes,
  SearchFilter, OrganizersFilterReq,
  ChangeRoleReq, ResetPasswordReq, ToggleOrganizerApprovalReq,
  RegisterReq, LogoutReq, ChangePasswordReq,
  ForgotPasswordReq, SetPasswordReq, ProfileUpdateReq, ProfileRes, CreateUserReq,
  NotificationTemplateReq, NotificationTemplateFilterReq, NotificationFilterReq,
  SendNotificationReq, NotificationTemplateRes, NotificationLogRes,
  FileUploadRes, DropdownRes, UserDropdownFilterReq,
} from "./types";

const BASE_URL   = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const AUTH       = "/auth/api/v1";
const ADMIN      = "/auth/api/v1/admin";
const DOCUMENT   = "/document/api/v1/files";
const NOTIF      = "/notification/api/v1";
const NOTIF_ADM  = "/notification/api/v1/admin/notifications";
const NOTIF_ME   = "/notification/api/v1/notifications";

// ════════════════════════════════════════
//  Token helpers
// ════════════════════════════════════════

export const getAccessToken  = () => typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
export const getRefreshToken = () => typeof window !== "undefined" ? localStorage.getItem("refreshToken") : null;

export function setTokens(access: string, refresh: string) {
  localStorage.setItem("accessToken", access);
  localStorage.setItem("refreshToken", refresh);
}

export function clearTokens() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

// ════════════════════════════════════════
//  Refresh lock
// ════════════════════════════════════════

let refreshing = false;
let queue: Array<{ resolve: (t: string) => void; reject: (e: Error) => void }> = [];

function drainQueue(err: Error | null, token: string | null) {
  queue.forEach(({ resolve, reject }) => (err ? reject(err) : resolve(token!)));
  queue = [];
}

async function doRefresh(): Promise<string> {
  const rt = getRefreshToken();
  if (!rt) { clearTokens(); window.location.href = "/login"; throw new Error("No refresh token"); }

  const res = await fetch(`${BASE_URL}${AUTH}/refresh-token`, {
    method: "POST",
    headers: buildHeaders(false),
    body: JSON.stringify({ data: { refreshToken: rt } } satisfies GlobalApiReq<{ refreshToken: string }>),
  });

  if (!res.ok) { clearTokens(); window.location.href = "/login"; throw new Error("Session expired"); }
  const json: GlobalApiRes<AuthRes> = await res.json();
  setTokens(json.data.accessToken, json.data.refreshToken);
  return json.data.accessToken;
}

// ════════════════════════════════════════
//  Core fetch
// ════════════════════════════════════════

function buildHeaders(auth: boolean): Record<string, string> {
  const h: Record<string, string> = {
    "Content-Type": "application/json",
    "URN": crypto.randomUUID(),
    "deviceId": "WEB_ADMIN_PORTAL",
  };
  if (auth) {
    const tk = getAccessToken();
    if (tk) h["Authorization"] = `Bearer ${tk}`;
  }
  return h;
}

interface FetchOpts {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function api<T>(path: string, opts: FetchOpts = {}): Promise<GlobalApiRes<T>> {
  const { method = "GET", body, auth = true } = opts;
  let headers = buildHeaders(auth);

  let res = await fetch(`${BASE_URL}${path}`, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth) {
    if (!refreshing) {
      refreshing = true;
      try {
        const newTk = await doRefresh();
        drainQueue(null, newTk);
        headers = buildHeaders(true);
        res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
      } catch (err) { drainQueue(err as Error, null); throw err; }
      finally { refreshing = false; }
    } else {
      const newTk = await new Promise<string>((resolve, reject) => queue.push({ resolve, reject }));
      headers = buildHeaders(true);
      headers["Authorization"] = `Bearer ${newTk}`;
      res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || (json && json.success === false)) {
    throw new Error(json?.message || `Request failed (${res.status})`);
  }
  return json;
}

// ════════════════════════════════════════
//  Auth API
// ════════════════════════════════════════

export const authApi = {
  login: (username: string, password: string) =>
    api<AuthRes>(`${AUTH}/login`, {
      method: "POST",
      body: { data: { username, password } } satisfies GlobalApiReq<{ username: string; password: string }>,
      auth: false,
    }),

  register: (data: RegisterReq) =>
    api<number>(`${AUTH}/register`, { method: "POST", body: { data } }),

  refreshToken: (refreshToken: string) =>
    api<AuthRes>(`${AUTH}/refresh-token`, {
      method: "POST",
      body: { data: { refreshToken } },
      auth: false,
    }),

  logout: () => {
    const bearerToken = getAccessToken();
    const refreshToken = getRefreshToken();
    const body: LogoutReq = { bearerToken: bearerToken || undefined, refreshToken: refreshToken || undefined };
    return api<boolean>(`${AUTH}/logout`, { method: "POST", body, auth: false });
  },

  changePassword: (data: ChangePasswordReq) =>
    api<boolean>(`${AUTH}/change-password`, { method: "POST", body: { data } }),

  forgotPassword: (data: ForgotPasswordReq) =>
    api<null>(`${AUTH}/forgot-password`, { method: "POST", body: { data }, auth: false }),

  setPassword: (data: SetPasswordReq) =>
    api<null>(`${AUTH}/set-password`, { method: "POST", body: { data }, auth: false }),

  verifyEmail: (token: string) =>
    api<null>(`${AUTH}/verify-email?token=${encodeURIComponent(token)}`, { method: "POST", auth: false }),

  updateProfile: (data: ProfileUpdateReq) =>
    api<number>(`${AUTH}/user/profile`, { method: "PATCH", body: { data } }),

  getProfile: () =>
    api<ProfileRes>(`${AUTH}/user/profile`),
};

// ════════════════════════════════════════
//  Admin API
// ════════════════════════════════════════

export const adminApi = {
  // ── Users ──

  getUsers: (filter: SearchFilter = {}) =>
    api<PaginatedRes<UserRes>>(`${ADMIN}/users`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 10 } },
    }),

  getUser: (id: number) =>
    api<UserRes>(`${ADMIN}/users/${id}`),

  changeRole: (data: ChangeRoleReq) =>
    api<number>(`${ADMIN}/change-role`, { method: "PATCH", body: { data } }),

  toggleStatus: (id: number) =>
    api<number>(`${ADMIN}/users/${id}/toggle-status`, { method: "PATCH" }),

  deleteUser: (id: number) =>
    api<number>(`${ADMIN}/users/${id}`, { method: "DELETE" }),

  resetPassword: (data: ResetPasswordReq) =>
    api<number>(`${ADMIN}/users/reset-password`, { method: "PATCH", body: { data } }),

  // ── Organizer verification ──

  getOrganizers: (filter: OrganizersFilterReq = {}) =>
    api<PaginatedRes<OrganizerVerificationRes>>(`${ADMIN}/organizers`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", verificationStatus: filter.verificationStatus || null, page: filter.page || 1, size: filter.size || 10 } },
    }),

  getOrganizer: (id: number) =>
    api<OrganizerVerificationRes>(`${ADMIN}/organizers/${id}`),

  toggleOrganizerApproval: (data: ToggleOrganizerApprovalReq) =>
    api<number>(`${ADMIN}/organizers/approval`, { method: "POST", body: { data } }),

  createUser: (data: CreateUserReq) =>
    api<number>(`${ADMIN}/users/create`, { method: "POST", body: { data } }),

  getUsersDropdown: (filter: UserDropdownFilterReq = {}) =>
    api<PaginatedRes<DropdownRes>>(`${ADMIN}/users/dropdown`, {
      method: "POST",
      body: { data: { userType: filter.userType || null, searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 20 } },
    }),
};

// ════════════════════════════════════════
//  Notification Template API (admin)
// ════════════════════════════════════════

export const notificationTemplateApi = {
  create: (data: NotificationTemplateReq) =>
    api<number>(`${NOTIF}/templates`, { method: "POST", body: { data } }),

  getById: (id: number) =>
    api<NotificationTemplateRes>(`${NOTIF}/templates/by-id`, { method: "POST", body: { data: { id } } }),

  getPage: (filter: NotificationTemplateFilterReq = {}) =>
    api<PaginatedRes<NotificationTemplateRes>>(`${NOTIF}/templates/page`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 10 } },
    }),

  getDropdown: () =>
    api<DropdownRes[]>(`${NOTIF}/templates/dropdown`),

  previewEmail: (body: string) =>
    api<string>(`${NOTIF}/templates/preview-email`, { method: "POST", body: { data: { body } } }),

  update: (data: NotificationTemplateReq) =>
    api<number>(`${NOTIF}/templates/update`, { method: "PATCH", body: { data } }),

  toggle: (id: number) =>
    api<number>(`${NOTIF}/templates/toggle`, { method: "PATCH", body: { data: { id } } }),

  delete: (id: number) =>
    api<number>(`${NOTIF}/templates/delete`, { method: "DELETE", body: { data: { id } } }),
};

// ════════════════════════════════════════
//  Notification Admin API
// ════════════════════════════════════════

export const notificationAdminApi = {
  getLogs: (filter: NotificationFilterReq = {}) =>
    api<PaginatedRes<NotificationLogRes>>(`${NOTIF_ADM}/page`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", type: filter.type || null, status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),

  send: (data: SendNotificationReq) =>
    api<boolean>(`${NOTIF_ADM}/send`, { method: "POST", body: { data } }),
};

// ════════════════════════════════════════
//  My Notifications API (in-app bell)
// ════════════════════════════════════════

export const notificationApi = {
  getMyNotifications: (filter: NotificationFilterReq = {}) =>
    api<PaginatedRes<NotificationLogRes>>(`${NOTIF_ME}/page`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", type: filter.type || null, status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),

  markAsRead: (id: number) =>
    api<number>(`${NOTIF_ME}/read`, { method: "PATCH", body: { data: { id } } }),

  markAllAsRead: () =>
    api<boolean>(`${NOTIF_ME}/read-all`, { method: "PATCH" }),
};

// ════════════════════════════════════════
//  Storage API  (multipart/form-data — NOT wrapped in GlobalApiReq)
// ════════════════════════════════════════

export const storageApi = {
  uploadFile: async (file: File, type: "DOCUMENT" | "IMAGE" = "DOCUMENT"): Promise<GlobalApiRes<FileUploadRes[]>> => {
    const formData = new FormData();
    formData.append("files", file);
    formData.append("type", type);

    const headers: Record<string, string> = {
      URN: crypto.randomUUID(),
      deviceId: "WEB_ADMIN_PORTAL",
    };
    const token = getAccessToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}${DOCUMENT}/upload`, {
      method: "POST",
      headers,
      body: formData,
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || (json && json.success === false)) {
      throw new Error(json?.message || `Upload failed (${res.status})`);
    }
    return json as GlobalApiRes<FileUploadRes[]>;
  },

  uploadVerificationDocument: (file: File) => storageApi.uploadFile(file, "DOCUMENT"),

  uploadImage: (file: File) => storageApi.uploadFile(file, "IMAGE"),

  getDocumentFile: async (id: number): Promise<{ url: string; mimeType: string; filename: string }> => {
    const token = getAccessToken();
    const res = await fetch(`${BASE_URL}${DOCUMENT}/get-file/${id}`, {
      headers: {
        "URN": crypto.randomUUID(),
        "deviceId": "WEB_ADMIN_PORTAL",
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error(`Failed to load document (${res.status})`);
    const blob = await res.blob();
    const mimeType = res.headers.get("content-type") || blob.type || "application/octet-stream";
    const disposition = res.headers.get("content-disposition") || "";
    const fnMatch = disposition.match(/filename="([^"]+)"/);
    const filename = fnMatch?.[1] || `document-${id}`;
    return { url: URL.createObjectURL(blob), mimeType, filename };
  },
};
