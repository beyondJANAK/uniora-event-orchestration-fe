// ── API Wrappers (matches GlobalApiReq / GlobalApiRes / PaginatedRes) ──

export interface GlobalApiReq<T> {
  data: T;
}

export interface GlobalApiRes<T> {
  success: boolean;
  message: string;
  data: T;
  statusCode: number;
}

export interface PaginatedRes<T> {
  content: T[];
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
}

// ── Auth DTOs ──

export interface AuthReq {
  username: string;
  password: string;
}

export interface AuthRes {
  accessToken: string;
  refreshToken: string;
  userId: number;
  username: string;
  fullName: string;
  role: string;
  userType: string;
}

export interface RegisterReq {
  username: string;
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  userType?: string;
  verificationDocumentId?: number;
}

export interface LogoutReq {
  bearerToken?: string;
  refreshToken?: string;
}

export interface ChangePasswordReq {
  password: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordReq {
  username: string;
}

export interface SetPasswordReq {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface ProfileUpdateReq {
  fullName?: string;
  phoneNumber?: string;
  profileImageId?: number;
}

export interface ProfileRes {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  profileImageId: number | null;
}

export interface CreateUserReq {
  username: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  userType: string;
  verificationDocumentId?: number;
}

// ── Admin DTOs ──

export interface SearchFilter {
  searchValue?: string;
  page?: number;
  size?: number;
  fromDate?: string;
  toDate?: string;
}

export interface OrganizersFilterReq extends SearchFilter {
  verificationStatus?: string;
}

export interface ChangeRoleReq {
  userId: number;
  roleCode: string;
}

export interface ResetPasswordReq {
  userId: number;
  password: string;
}

export interface ToggleOrganizerApprovalReq {
  id: number;
  isApproved: boolean;
  note?: string;
}

// ── Response DTOs ──

export interface UserRes {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  userType: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdDate: string;
}

export interface OrganizerVerificationRes {
  id: number;
  username: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  verificationStatus: string;
  verificationDocumentId: number | null;
  verificationNote: string | null;
  createdDate: string;
  verifiedDate: string | null;
  verifiedBy: string | null;
  verifiedById: number | null;
}

// ── Notification DTOs ──

export const NOTIFICATION_TEMPLATE_NAMES = [
  "FORGOT_PASSWORD",
  "WELCOME_VERIFY_EMAIL",
  "WELCOME_SET_PASSWORD",
] as const;
export type NotificationTemplateName = (typeof NOTIFICATION_TEMPLATE_NAMES)[number];

export const NOTIFICATION_CHANNELS = ["EMAIL", "IN_APP"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export interface NotificationTemplateReq {
  id?: number;
  name: NotificationTemplateName;
  emailSubject?: string;
  emailBody?: string;
  inAppBody?: string;
  variables?: string;
  description?: string;
}

export interface NotificationTemplateFilterReq {
  searchValue?: string;
  page?: number;
  size?: number;
}

export interface NotificationFilterReq {
  searchValue?: string;
  status?: string;
  type?: string;
  page?: number;
  size?: number;
}

export interface SendNotificationReq {
  userId: number;
  // Either templateName, or at least one custom*Body field, is required.
  templateName?: NotificationTemplateName;
  channels: NotificationChannel[];
  variables?: Record<string, string>;
  customEmailSubject?: string;
  customEmailBody?: string;
  customInAppBody?: string;
}

export interface NotificationTemplateRes {
  id: number;
  name: string;
  emailSubject: string | null;
  emailBody: string | null;
  inAppBody: string | null;
  variables: string | null;
  description: string | null;
  active: boolean;
  createdDate: string;
  modifiedDate: string;
}

export interface NotificationLogRes {
  id: number;
  userId: number;
  templateName: string;
  type: string;
  status: string;
  subject: string | null;
  body: string;
  readAt: string | null;
  errorMessage: string | null;
  createdDate: string;
}

export interface DropdownRes {
  id: number;
  name: string;
}

export interface UserDropdownFilterReq {
  userType?: string;
  searchValue?: string;
  page?: number;
  size?: number;
}

// Variables auto-filled server-side — never shown as admin-editable inputs.
export const RESERVED_NOTIFICATION_VARIABLES = ["userName", "userEmail", "resetLink", "verifyLink", "setPasswordLink"] as const;

// ── Enums (matching backend) ──

export const USER_TYPES = [
  "SUPER_ADMIN",
  "EVENT_ORGANIZER",
  "EVENT_MANAGER",
  "CUSTOMER",
  "VOLUNTEER",
  "TICKET_INSPECTOR",
] as const;

export const VERIFICATION_STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;

// ── Object Storage ──

export interface FileUploadRes {
  id: number;
  originalName: string;
  objectName: string;
  extension: string;
  sizeBytes: number;
  mimeType: string;
}

// ── Navigation ──

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  /** If defined, only users whose userType is in this list see this item */
  roles?: string[];
}
