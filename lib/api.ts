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
  MasterDataReq, MasterDataRes, CurrencyReq, CurrencyRes,
  VenueReq, VenueRes, EventReq, EventRes, EventListRes,
  MyEventsFilterReq, AdminEventFilterReq, ForceStatusChangeReq, CancelEventReq,
  TicketTypeReq, TicketTypeRes, TicketSummaryRes,
  AddEventImagesReq, EventImageRes, ReorderImagesReq,
  EventScheduleReq, EventScheduleRes, EventFaqReq, EventFaqRes,
  EventStaffReq, EventStaffRes, RemoveStaffReq, SearchStaffUserReq, SearchStaffUserRes,
  UpdateAssignmentDatesReq, UpdateAssignmentRoleReq,
  StaffAccessInfoRes, EventAnalyticsSummaryRes, CheckinStatsRes,
  StaffSessionRes, StaffAssignmentRes,
  VolunteerTaskReq, VolunteerTaskRes, UpdateTaskStatusReq,
  ScanTicketReq, ScanTicketRes,
  StaffIdentityRes,
  EventSearchReq, PublicEventListRes, PublicEventDetailRes,
  CreateBookingReq, InitiatePaymentReq, InitiatePaymentRes, BookingRes, BookingListRes, ReceiptRes,
  CancelBookingReq, MarkRefundedReq,
  SubmitFeedbackReq, FeedbackRes, FeedbackSummaryRes,
  OrganizerRevenueSummaryRes, PayoutAccountReq, PayoutAccountRes,
  PlatformSettingReq, PlatformSettingRes, RecordPayoutReq, PayoutRes, OrganizerEarningsRes,
  AdminBookingFilterReq,
  SalesTrendPointRes,
  PlatformOverviewRes, MonthlyRevenueRes, TopEventRes, CategoryBreakdownRes, BookingStatusBreakdownRes,
  AdminDashboardRes, OrganizerDashboardRes,
  ReportFilterReq, EventReportRow, BookingReportRow, RevenueReportRow, PayoutReportRow,
  TransferBookingReq, ValidateDiscountRes,
  CreateDiscountCodeReq, DiscountCodeRes,
  WaitlistEntryRes,
  AuditLogFilterReq, AuditLogHistoryFilterReq, AuditLogRes,
  ChatMessageRes, ChatHistoryReq, ChatUnreadRes, ChatSeenRes,
} from "./types";
import { generateUuid } from "@/lib/uuid";

export const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const AUTH       = "/auth/api/v1";
const ADMIN      = "/auth/api/v1/admin";
const DOCUMENT   = "/document/api/v1/files";
const NOTIF      = "/notification/api/v1";
const NOTIF_ADM  = "/notification/api/v1/admin/notifications";
const NOTIF_ME   = "/notification/api/v1/notifications";
const EVENT      = "/event/api/v1";
const EVENT_ADMIN_MASTER = "/event/api/v1/admin/master";
const EVENT_MASTER       = "/event/api/v1/master";
const EVENT_ADMIN_EVENTS = "/event/api/v1/admin/events";
const REPORT     = "/report/api/v1";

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

// Staff sessions are a completely separate auth domain from normal users - own token, own
// storage key, no refresh flow (short-lived; staff just request a new OTP when it expires).
export const getStaffToken = () => typeof window !== "undefined" ? localStorage.getItem("staffToken") : null;

export function setStaffSession(session: StaffSessionRes) {
  localStorage.setItem("staffToken", session.token);
  localStorage.setItem("staffIdentity", JSON.stringify({
    staffIdentityId: session.staffIdentityId,
    fullName: session.fullName,
    email: session.email,
  }));
}

export function getStaffIdentity(): { staffIdentityId: number; fullName: string; email: string } | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("staffIdentity");
  return raw ? JSON.parse(raw) : null;
}

export function clearStaffSession() {
  localStorage.removeItem("staffToken");
  localStorage.removeItem("staffIdentity");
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
    "URN": generateUuid(),
    "deviceId": "WEB_ADMIN_PORTAL",
    // Skips ngrok free-tier's HTML interstitial warning page when BASE_URL points at an
    // ngrok tunnel (local backend exposed for a Vercel preview deploy) - without this header
    // ngrok returns its own HTML page instead of proxying to the real backend, which then
    // fails as a bogus CORS error since that page has no Access-Control-Allow-Origin header.
    // Harmless no-op against a real gateway.
    "ngrok-skip-browser-warning": "true",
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

// Separate fetch path for staff (volunteer/manager/gate-keeper) endpoints - these carry their
// own OTP-issued session token, never the normal user's accessToken, and have no refresh flow.
async function staffApi<T>(path: string, opts: FetchOpts = {}): Promise<GlobalApiRes<T>> {
  const { method = "GET", body, auth = true } = opts;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "URN": generateUuid(),
    "deviceId": "WEB_ADMIN_PORTAL",
    "ngrok-skip-browser-warning": "true",
  };
  if (auth) {
    const tk = getStaffToken();
    if (tk) headers["Authorization"] = `Bearer ${tk}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined,
  });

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
    api<number>(`${NOTIF_ADM}/send`, { method: "POST", body: { data } }),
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

// Event staff (volunteer/gatekeeper/manager) have no auth-service account, so their in-app
// notifications are scoped by their staff session token (email) instead of a userId - see
// notification-service's StaffNotificationController.
const NOTIF_STAFF = "/notification/api/v1/staff/notifications";

export const staffNotificationApi = {
  getMyNotifications: (filter: NotificationFilterReq = {}) =>
    staffApi<PaginatedRes<NotificationLogRes>>(`${NOTIF_STAFF}/page`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", type: filter.type || null, status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),

  markAsRead: (id: number) =>
    staffApi<number>(`${NOTIF_STAFF}/read`, { method: "PATCH", body: { data: { id } } }),

  markAllAsRead: () =>
    staffApi<boolean>(`${NOTIF_STAFF}/read-all`, { method: "PATCH" }),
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
      URN: generateUuid(),
      deviceId: "WEB_ADMIN_PORTAL",
      "ngrok-skip-browser-warning": "true",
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
        "URN": generateUuid(),
        "deviceId": "WEB_ADMIN_PORTAL",
        "ngrok-skip-browser-warning": "true",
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

// ════════════════════════════════════════
//  Master Data — Public read (active only, any authenticated user)
// ════════════════════════════════════════

export const masterDataApi = {
  getEventTypes: () => api<MasterDataRes[]>(`${EVENT_MASTER}/event-types`),
  getEventCategories: () => api<MasterDataRes[]>(`${EVENT_MASTER}/event-categories`),
  getVenueTypes: () => api<MasterDataRes[]>(`${EVENT_MASTER}/venue-types`),
  getSeatTypes: () => api<MasterDataRes[]>(`${EVENT_MASTER}/seat-types`),
  getTicketCategories: () => api<MasterDataRes[]>(`${EVENT_MASTER}/ticket-categories`),
  getCurrencies: () => api<CurrencyRes[]>(`${EVENT_MASTER}/currencies`),
};

// ════════════════════════════════════════
//  Master Data — Admin CRUD
// ════════════════════════════════════════

function masterDataAdminGroup<T extends MasterDataReq, R extends MasterDataRes>(segment: string) {
  return {
    save: (data: T) => api<number>(`${EVENT_ADMIN_MASTER}/${segment}`, { method: "POST", body: { data } }),
    toggle: (id: number) => api<number>(`${EVENT_ADMIN_MASTER}/${segment}/${id}/toggle`, { method: "PATCH" }),
    getById: (id: number) => api<R>(`${EVENT_ADMIN_MASTER}/${segment}/${id}`),
    list: (filter: SearchFilter = {}) =>
      api<PaginatedRes<R>>(`${EVENT_ADMIN_MASTER}/${segment}/list`, {
        method: "POST",
        body: { data: { searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 50 } },
      }),
  };
}

export const adminMasterDataApi = {
  eventTypes: masterDataAdminGroup<MasterDataReq, MasterDataRes>("event-types"),
  eventCategories: masterDataAdminGroup<MasterDataReq, MasterDataRes>("event-categories"),
  venueTypes: masterDataAdminGroup<MasterDataReq, MasterDataRes>("venue-types"),
  seatTypes: masterDataAdminGroup<MasterDataReq, MasterDataRes>("seat-types"),
  ticketCategories: masterDataAdminGroup<MasterDataReq, MasterDataRes>("ticket-categories"),

  currencies: {
    save: (data: CurrencyReq) => api<number>(`${EVENT_ADMIN_MASTER}/currencies`, { method: "POST", body: { data } }),
    toggle: (id: number) => api<number>(`${EVENT_ADMIN_MASTER}/currencies/${id}/toggle`, { method: "PATCH" }),
    getById: (id: number) => api<CurrencyRes>(`${EVENT_ADMIN_MASTER}/currencies/${id}`),
    list: (filter: SearchFilter = {}) =>
      api<PaginatedRes<CurrencyRes>>(`${EVENT_ADMIN_MASTER}/currencies/list`, {
        method: "POST",
        body: { data: { searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 50 } },
      }),
  },
};

// ════════════════════════════════════════
//  Public event discovery (no auth — whitelisted on the gateway)
// ════════════════════════════════════════

export const publicEventApi = {
  search: (req: EventSearchReq = {}) =>
    api<PaginatedRes<PublicEventListRes>>(`${EVENT}/events/search`, {
      method: "POST",
      body: { data: { ...req, searchValue: req.searchValue || "", page: req.page || 1, size: req.size || 12 } },
      auth: false,
    }),
  getDetail: (id: number) =>
    api<PublicEventDetailRes>(`${EVENT}/events/${id}/public`, { auth: false }),
  getFeatured: () => api<PublicEventListRes[]>(`${EVENT}/events/featured`, { auth: false }),
  getUpcoming: () => api<PublicEventListRes[]>(`${EVENT}/events/upcoming`, { auth: false }),
};

// ════════════════════════════════════════
//  Venues (organizer)
// ════════════════════════════════════════

export const venueApi = {
  save: (data: VenueReq) => api<number>(`${EVENT}/venues`, { method: "POST", body: { data } }),
  delete: (id: number) => api<number>(`${EVENT}/venues/${id}`, { method: "DELETE" }),
  getById: (id: number) => api<VenueRes>(`${EVENT}/venues/${id}`),
  getMyVenues: (filter: SearchFilter = {}) =>
    api<PaginatedRes<VenueRes>>(`${EVENT}/venues/my-venues`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 10 } },
    }),
  search: (filter: SearchFilter = {}) =>
    api<PaginatedRes<VenueRes>>(`${EVENT}/venues/search`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", page: filter.page || 1, size: filter.size || 20 } },
    }),
};

// ════════════════════════════════════════
//  Events (organizer)
// ════════════════════════════════════════

export const eventApi = {
  save: (data: EventReq) => api<number>(`${EVENT}/events`, { method: "POST", body: { data } }),
  delete: (id: number) => api<number>(`${EVENT}/events/${id}`, { method: "DELETE" }),
  getById: (id: number) => api<EventRes>(`${EVENT}/events/${id}`),
  getMyEvents: (filter: MyEventsFilterReq = {}) =>
    api<PaginatedRes<EventListRes>>(`${EVENT}/events/my-events`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),
  publish: (id: number) => api<number>(`${EVENT}/events/${id}/publish`, { method: "POST" }),
  cancel: (id: number, data: CancelEventReq) => api<number>(`${EVENT}/events/${id}/cancel`, { method: "POST", body: { data } }),
};

// ════════════════════════════════════════
//  Ticket Types (organizer + event manager)
// ════════════════════════════════════════

export const ticketTypeApi = {
  save: (eventId: number, data: TicketTypeReq) =>
    api<number>(`${EVENT}/events/${eventId}/tickets`, { method: "POST", body: { data } }),
  toggle: (eventId: number, id: number) =>
    api<number>(`${EVENT}/events/${eventId}/tickets/${id}/toggle`, { method: "PATCH" }),
  list: (eventId: number) => api<TicketTypeRes[]>(`${EVENT}/events/${eventId}/tickets`),
  summary: (eventId: number) => api<TicketSummaryRes>(`${EVENT}/events/${eventId}/tickets/summary`),
};

// ════════════════════════════════════════
//  Event Images (organizer)
// ════════════════════════════════════════

export const eventImageApi = {
  add: (eventId: number, data: AddEventImagesReq) =>
    api<number[]>(`${EVENT}/events/${eventId}/images`, { method: "POST", body: { data } }),
  delete: (eventId: number, id: number) =>
    api<number>(`${EVENT}/events/${eventId}/images/${id}`, { method: "DELETE" }),
  reorder: (eventId: number, data: ReorderImagesReq) =>
    api<null>(`${EVENT}/events/${eventId}/images/reorder`, { method: "PATCH", body: { data } }),
  list: (eventId: number) => api<EventImageRes[]>(`${EVENT}/events/${eventId}/images`),
};

// ════════════════════════════════════════
//  Event Schedule (organizer)
// ════════════════════════════════════════

export const eventScheduleApi = {
  save: (eventId: number, data: EventScheduleReq) =>
    api<number>(`${EVENT}/events/${eventId}/schedule`, { method: "POST", body: { data } }),
  delete: (eventId: number, id: number) =>
    api<number>(`${EVENT}/events/${eventId}/schedule/${id}`, { method: "DELETE" }),
  list: (eventId: number) => api<EventScheduleRes[]>(`${EVENT}/events/${eventId}/schedule`),
};

// ════════════════════════════════════════
//  Event FAQs (organizer)
// ════════════════════════════════════════

export const eventFaqApi = {
  save: (eventId: number, data: EventFaqReq) =>
    api<number>(`${EVENT}/events/${eventId}/faqs`, { method: "POST", body: { data } }),
  delete: (eventId: number, id: number) =>
    api<number>(`${EVENT}/events/${eventId}/faqs/${id}`, { method: "DELETE" }),
  list: (eventId: number) => api<EventFaqRes[]>(`${EVENT}/events/${eventId}/faqs`),
};

// ════════════════════════════════════════
//  Event Staff (organizer + event manager)
// ════════════════════════════════════════

export const eventStaffApi = {
  add: (eventId: number, data: EventStaffReq) =>
    api<number>(`${EVENT}/events/${eventId}/staff`, { method: "POST", body: { data } }),
  list: (eventId: number, role?: string) =>
    api<EventStaffRes[]>(`${EVENT}/events/${eventId}/staff${role ? `?role=${encodeURIComponent(role)}` : ""}`),
  getById: (eventId: number, id: number) =>
    api<EventStaffRes>(`${EVENT}/events/${eventId}/staff/${id}`),
  remove: (eventId: number, id: number, data: RemoveStaffReq) =>
    api<number>(`${EVENT}/events/${eventId}/staff/${id}/remove`, { method: "PATCH", body: { data } }),
  resend: (eventId: number, id: number) =>
    api<number>(`${EVENT}/events/${eventId}/staff/${id}/resend`, { method: "POST" }),
  searchUser: (eventId: number, data: SearchStaffUserReq) =>
    api<SearchStaffUserRes>(`${EVENT}/events/${eventId}/staff/search-user`, { method: "POST", body: { data } }),
  updateDates: (eventId: number, id: number, data: UpdateAssignmentDatesReq) =>
    api<number>(`${EVENT}/events/${eventId}/staff/${id}/dates`, { method: "PATCH", body: { data } }),
  updateRole: (eventId: number, id: number, data: UpdateAssignmentRoleReq) =>
    api<number>(`${EVENT}/events/${eventId}/staff/${id}/role`, { method: "PATCH", body: { data } }),
  toggleScanPermission: (eventId: number, id: number) =>
    api<boolean>(`${EVENT}/events/${eventId}/staff/${id}/scan-permission`, { method: "PATCH" }),
};

// ════════════════════════════════════════
//  Staff Access — public, token-based (no Bearer auth)
// ════════════════════════════════════════

export const staffAccessApi = {
  validate: (token: string) =>
    api<StaffAccessInfoRes>(`${EVENT}/staff-access?token=${encodeURIComponent(token)}`, { auth: false }),
  accept: (token: string) =>
    api<number>(`${EVENT}/staff-access/accept?token=${encodeURIComponent(token)}`, { method: "POST", auth: false }),
  decline: (token: string) =>
    api<number>(`${EVENT}/staff-access/decline?token=${encodeURIComponent(token)}`, { method: "POST", auth: false }),
};

// ════════════════════════════════════════
//  Staff Login — OTP-based, own session token (no Bearer auth for request/verify)
// ════════════════════════════════════════

export const staffLoginApi = {
  requestOtp: (email: string) =>
    staffApi<number>(`${EVENT}/staff/login/request-otp`, { method: "POST", body: { data: { email } }, auth: false }),
  verifyOtp: (email: string, otp: string) =>
    staffApi<StaffSessionRes>(`${EVENT}/staff/login/verify-otp`, { method: "POST", body: { data: { email, otp } }, auth: false }),
  getMyAssignments: () =>
    staffApi<StaffAssignmentRes[]>(`${EVENT}/staff/me/events`),
};

export const ticketScanApi = {
  scan: (eventId: number, data: ScanTicketReq) =>
    staffApi<ScanTicketRes>(`${EVENT}/staff/events/${eventId}/scan`, { method: "POST", body: { data } }),
};

export const volunteerTaskApi = {
  list: (eventId: number) => api<VolunteerTaskRes[]>(`${EVENT}/events/${eventId}/tasks`),
  create: (eventId: number, data: VolunteerTaskReq) =>
    api<VolunteerTaskRes>(`${EVENT}/events/${eventId}/tasks`, { method: "POST", body: { data } }),
  update: (eventId: number, taskId: number, data: VolunteerTaskReq) =>
    api<VolunteerTaskRes>(`${EVENT}/events/${eventId}/tasks/${taskId}`, { method: "PUT", body: { data } }),
  remove: (eventId: number, taskId: number) =>
    api<null>(`${EVENT}/events/${eventId}/tasks/${taskId}`, { method: "DELETE" }),
  getMyTasks: () => staffApi<VolunteerTaskRes[]>(`${EVENT}/staff/me/tasks`),
  updateMyStatus: (taskId: number, data: UpdateTaskStatusReq) =>
    staffApi<VolunteerTaskRes>(`${EVENT}/staff/tasks/${taskId}/status`, { method: "PUT", body: { data } }),
};

// ════════════════════════════════════════
//  Event Analytics (organizer + event manager)
// ════════════════════════════════════════

export const eventAnalyticsApi = {
  getSummary: (eventId: number) => api<EventAnalyticsSummaryRes>(`${EVENT}/events/${eventId}/analytics/summary`),
  getCheckinStats: (eventId: number) => api<CheckinStatsRes>(`${EVENT}/events/${eventId}/analytics/checkin-stats`),
  getSalesTrend: (eventId: number) => api<SalesTrendPointRes[]>(`${EVENT}/events/${eventId}/analytics/sales-trend`),
};

// ════════════════════════════════════════
//  Admin — Event Oversight
// ════════════════════════════════════════

export const adminEventApi = {
  listAll: (filter: AdminEventFilterReq = {}) =>
    api<PaginatedRes<EventListRes>>(`${EVENT_ADMIN_EVENTS}`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),
  getById: (id: number) => api<EventRes>(`${EVENT_ADMIN_EVENTS}/${id}`),
  toggleFeatured: (id: number) => api<number>(`${EVENT_ADMIN_EVENTS}/${id}/feature`, { method: "PATCH" }),
  forceStatus: (id: number, data: ForceStatusChangeReq) =>
    api<number>(`${EVENT_ADMIN_EVENTS}/${id}/status`, { method: "PATCH", body: { data } }),
  approveEvent: (id: number) => api<number>(`${EVENT_ADMIN_EVENTS}/${id}/approve`, { method: "POST" }),
  rejectEvent: (id: number, reason: string) =>
    api<number>(`${EVENT_ADMIN_EVENTS}/${id}/reject`, { method: "POST", body: { data: { reason } } }),
};

// ════════════════════════════════════════
//  Bookings & Payments (customer)
// ════════════════════════════════════════

export const bookingApi = {
  create: (data: CreateBookingReq) =>
    api<BookingRes>(`${EVENT}/bookings`, { method: "POST", body: { data } }),
  initiatePayment: (bookingId: number, data: InitiatePaymentReq) =>
    api<InitiatePaymentRes>(`${EVENT}/bookings/${bookingId}/initiate-payment`, { method: "POST", body: { data } }),
  getMine: () => api<BookingListRes[]>(`${EVENT}/bookings/my`),
  getById: (id: number) => api<BookingRes>(`${EVENT}/bookings/${id}`),
  getReceipt: (id: number) => api<ReceiptRes>(`${EVENT}/bookings/${id}/receipt`),
  cancel: (id: number, data?: CancelBookingReq) =>
    api<void>(`${EVENT}/bookings/${id}/cancel`, { method: "POST", body: { data: data ?? {} } }),
  transfer: (id: number, data: TransferBookingReq) =>
    api<void>(`${EVENT}/bookings/${id}/transfer`, { method: "POST", body: { data } }),
  validatePromoCode: (code: string, eventId: number, subtotal: number) =>
    api<ValidateDiscountRes>(`${EVENT}/discount-codes/validate?code=${encodeURIComponent(code)}&eventId=${eventId}&subtotal=${subtotal}`, { auth: false }),
};

// ════════════════════════════════════════
//  Event Feedback (public read, customer write)
// ════════════════════════════════════════

export const feedbackApi = {
  listForEvent: (eventId: number) => api<FeedbackRes[]>(`${EVENT}/events/${eventId}/feedback`, { auth: false }),
  getSummary: (eventId: number) => api<FeedbackSummaryRes>(`${EVENT}/events/${eventId}/feedback/summary`, { auth: false }),
  submit: (eventId: number, data: SubmitFeedbackReq) =>
    api<number>(`${EVENT}/events/${eventId}/feedback/submit`, { method: "POST", body: { data } }),
};

// ════════════════════════════════════════
//  Organizer Revenue & Payout Account
// ════════════════════════════════════════

export const organizerRevenueApi = {
  getSummary: () => api<OrganizerRevenueSummaryRes>(`${EVENT}/organizer/revenue/summary`),
  listBookings: (filter: { searchValue?: string; status?: string; page?: number; size?: number } = {}) =>
    api<PaginatedRes<BookingListRes>>(`${EVENT}/organizer/revenue/bookings`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),
  getEventBookings: (eventId: number) => api<BookingListRes[]>(`${EVENT}/organizer/revenue/events/${eventId}/bookings`),
  getPayoutAccount: () => api<PayoutAccountRes>(`${EVENT}/organizer/payout-account`),
  savePayoutAccount: (data: PayoutAccountReq) =>
    api<PayoutAccountRes>(`${EVENT}/organizer/payout-account`, { method: "PUT", body: { data } }),
  getPayoutHistory: () => api<PayoutRes[]>(`${EVENT}/organizer/revenue/payouts`),
};

// ════════════════════════════════════════
//  Admin — Bookings, Platform Settings, Payouts
// ════════════════════════════════════════

export const adminBookingApi = {
  listAll: (filter: AdminBookingFilterReq = {}) =>
    api<PaginatedRes<BookingListRes>>(`${EVENT}/admin/bookings`, {
      method: "POST",
      body: { data: { searchValue: filter.searchValue || "", status: filter.status || null, page: filter.page || 1, size: filter.size || 10 } },
    }),
  markRefunded: (id: number, data?: MarkRefundedReq) =>
    api<BookingListRes>(`${EVENT}/admin/bookings/${id}/refund`, { method: "POST", body: { data: data ?? {} } }),
  getPlatformSettings: () => api<PlatformSettingRes>(`${EVENT}/admin/platform-settings`),
  updatePlatformSettings: (data: PlatformSettingReq) =>
    api<PlatformSettingRes>(`${EVENT}/admin/platform-settings`, { method: "PUT", body: { data } }),
  getOrganizerEarnings: (organizerId: number) =>
    api<OrganizerEarningsRes>(`${EVENT}/admin/organizers/${organizerId}/earnings`),
  recordPayout: (organizerId: number, data: RecordPayoutReq) =>
    api<PayoutRes>(`${EVENT}/admin/organizers/${organizerId}/payouts`, { method: "POST", body: { data } }),
};

// ════════════════════════════════════════
//  Reporting (admin only)
// ════════════════════════════════════════

export const reportApi = {
  getOverview: () => api<PlatformOverviewRes>(`${REPORT}/reports/overview`),
  getRevenueTrend: () => api<MonthlyRevenueRes[]>(`${REPORT}/reports/revenue-trend`),
  getTopEvents: () => api<TopEventRes[]>(`${REPORT}/reports/top-events`),
  getCategoryBreakdown: () => api<CategoryBreakdownRes[]>(`${REPORT}/reports/category-breakdown`),
  getBookingStatusBreakdown: () => api<BookingStatusBreakdownRes[]>(`${REPORT}/reports/booking-status-breakdown`),
  getEventsReport: (filter: ReportFilterReq = {}) =>
    api<EventReportRow[]>(`${REPORT}/reports/events`, { method: "POST", body: filter }),
  getBookingsReport: (filter: ReportFilterReq = {}) =>
    api<BookingReportRow[]>(`${REPORT}/reports/bookings`, { method: "POST", body: filter }),
  getRevenueReport: () => api<RevenueReportRow[]>(`${REPORT}/reports/revenue`),
  getPayoutsReport: () => api<PayoutReportRow[]>(`${REPORT}/reports/payouts`),
  exportEventsUrl: () => `${BASE_URL}${REPORT}/reports/events/export`,
  exportBookingsUrl: () => `${BASE_URL}${REPORT}/reports/bookings/export`,
  exportRevenueUrl: () => `${BASE_URL}${REPORT}/reports/revenue/export`,
};

// ════════════════════════════════════════
//  Admin — Staff Management
// ════════════════════════════════════════

export const adminStaffApi = {
  list: (filter: SearchFilter) => api<PaginatedRes<StaffIdentityRes>>(`${EVENT}/admin/staff`, {
    method: "POST",
    body: { data: filter },
  }),
  getById: (id: number) => api<StaffIdentityRes>(`${EVENT}/admin/staff/${id}`),
};

// ════════════════════════════════════════
//  Dashboard
// ════════════════════════════════════════

export const dashboardApi = {
  getAdminDashboard: () => api<AdminDashboardRes>(`${EVENT}/admin/dashboard`),
  getOrganizerDashboard: () => api<OrganizerDashboardRes>(`${EVENT}/organizer/dashboard`),
};

// ════════════════════════════════════════
//  Event Cloning
// ════════════════════════════════════════

export const eventCloneApi = {
  clone: (id: number) => api<number>(`${EVENT}/events/my-events/${id}/clone`, { method: "POST" }),
};

// ════════════════════════════════════════
//  Discount Codes (Organizer)
// ════════════════════════════════════════

export const discountCodeApi = {
  create: (data: CreateDiscountCodeReq) =>
    api<DiscountCodeRes>(`${EVENT}/discount-codes`, { method: "POST", body: { data } }),
  listMyCodes: () => api<DiscountCodeRes[]>(`${EVENT}/discount-codes`),
  validate: (code: string, eventId: number, subtotal: number) =>
    api<ValidateDiscountRes>(`${EVENT}/discount-codes/validate?code=${encodeURIComponent(code)}&eventId=${eventId}&subtotal=${subtotal}`),
  delete: (id: number) => api<void>(`${EVENT}/discount-codes/${id}`, { method: "DELETE" }),
};

// ════════════════════════════════════════
//  Waitlist
// ════════════════════════════════════════

export const waitlistApi = {
  join: (eventId: number) =>
    api<WaitlistEntryRes>(`${EVENT}/events/${eventId}/waitlist`, { method: "POST" }),
  leave: (eventId: number) =>
    api<void>(`${EVENT}/events/${eventId}/waitlist`, { method: "DELETE" }),
  getCount: (eventId: number) =>
    api<number>(`${EVENT}/events/${eventId}/waitlist/count`, { auth: false }),
  getMyEntries: () => api<WaitlistEntryRes[]>(`${EVENT}/waitlist/my`),
};

// ════════════════════════════════════════
//  Audit Logs (Admin only)
// ════════════════════════════════════════

export const auditLogApi = {
  list: (filter: AuditLogFilterReq = {}) =>
    api<PaginatedRes<AuditLogRes>>(`${ADMIN}/audit-logs/page`, {
      method: "POST",
      body: {
        data: {
          searchValue: filter.searchValue ?? "",
          action: filter.action ?? null,
          fromDate: filter.fromDate || null,
          toDate: filter.toDate || null,
          page: filter.page ?? 1,
          size: filter.size ?? 20,
        },
      },
    }),
  history: (filter: AuditLogHistoryFilterReq) =>
    api<PaginatedRes<AuditLogRes>>(`${ADMIN}/audit-logs/history`, {
      method: "POST",
      body: { data: { tableName: filter.tableName, referenceId: filter.referenceId, page: filter.page ?? 1, size: filter.size ?? 15 } },
    }),
};

// ════════════════════════════════════════
//  Event Chat Room
// ════════════════════════════════════════
//
// Sending/receiving messages happens over the WebSocket at /event/ws/rooms/{eventId} (see
// chatWsUrl below) - these calls only issue the one-time connection ticket and serve
// history/unread-count/read-marker. Organizer and staff each have their own auth realm, so
// every method comes in an organizer (normal JWT, `api`) and staff (OTP session, `staffApi`)
// variant, mirroring volunteerTaskApi.

export const chatApi = {
  getOrganizerTicket: (eventId: number) =>
    api<string>(`${EVENT}/events/${eventId}/room/ws-ticket`, { method: "POST" }),
  getHistory: (eventId: number, data: ChatHistoryReq = {}) =>
    api<ChatMessageRes[]>(`${EVENT}/events/${eventId}/room/messages`, { method: "POST", body: { data } }),
  getUnreadCount: (eventId: number) =>
    api<ChatUnreadRes>(`${EVENT}/events/${eventId}/room/unread-count`),
  markRead: (eventId: number) =>
    api<null>(`${EVENT}/events/${eventId}/room/read`, { method: "POST" }),
  getSeen: (eventId: number) =>
    api<ChatSeenRes>(`${EVENT}/events/${eventId}/room/seen`),

  getStaffTicket: (eventId: number) =>
    staffApi<string>(`${EVENT}/staff/events/${eventId}/room/ws-ticket`, { method: "POST" }),
  getStaffHistory: (eventId: number, data: ChatHistoryReq = {}) =>
    staffApi<ChatMessageRes[]>(`${EVENT}/staff/events/${eventId}/room/messages`, { method: "POST", body: { data } }),
  getStaffUnreadCount: (eventId: number) =>
    staffApi<ChatUnreadRes>(`${EVENT}/staff/events/${eventId}/room/unread-count`),
  markStaffRead: (eventId: number) =>
    staffApi<null>(`${EVENT}/staff/events/${eventId}/room/read`, { method: "POST" }),
  getStaffSeen: (eventId: number) =>
    staffApi<ChatSeenRes>(`${EVENT}/staff/events/${eventId}/room/seen`),
};

// Builds the chat WebSocket URL. When BASE_URL is absolute (local dev, pointing straight at
// the gateway) it's derived directly. In production BASE_URL is the relative "/backend" Next.js
// rewrite prefix, which does NOT reliably proxy WebSocket upgrades - so in that case this
// connects to the current page's own origin at /event/ws/..., which Caddy forwards straight to
// the gateway (see deploy/Caddyfile's dedicated `handle /event/ws/*` block).
export function chatWsUrl(eventId: number, ticket: string): string {
  const query = `?ticket=${encodeURIComponent(ticket)}`;
  if (/^https?:\/\//.test(BASE_URL)) {
    return `${BASE_URL.replace(/^http/, "ws")}/event/ws/rooms/${eventId}${query}`;
  }
  // Local dev (`next dev`, no Caddy in front): NEXT_PUBLIC_API_URL is the relative "/backend"
  // Next.js rewrite prefix, but that rewrite only forwards plain HTTP - it doesn't proxy
  // WebSocket upgrades, and there's no Caddy here to hit /event/ws/* the way production does.
  // The gateway itself already routes /event/ws/** straight to the event service (Caddy is only
  // a domain/TLS layer in front of it in prod), so connect to it directly instead - using the
  // browser's own hostname (not a hardcoded "localhost") so this still works when the app is
  // opened from another device on the LAN via DEVICE_IP.
  const devWsGatewayPort = process.env.NEXT_PUBLIC_WS_GATEWAY_PORT;
  if (devWsGatewayPort && typeof window !== "undefined") {
    return `ws://${window.location.hostname}:${devWsGatewayPort}/event/ws/rooms/${eventId}${query}`;
  }
  const proto = typeof window !== "undefined" && window.location.protocol === "https:" ? "wss" : "ws";
  const host = typeof window !== "undefined" ? window.location.host : "";
  return `${proto}://${host}/event/ws/rooms/${eventId}${query}`;
}
