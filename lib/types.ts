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
