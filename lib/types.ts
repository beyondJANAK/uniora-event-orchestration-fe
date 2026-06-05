// ── API wrapper ──

export interface GlobalApiReq<T> {
  data: T;
}

export interface GlobalApiRes<T> {
  data: T;
  message: string;
  status: string;
  statusCode: number;
}

// ── Auth ──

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
}

export interface ChangePasswordReq {
  password: string;
  newPassword: string;
  confirmPassword: string;
}

// ── Users ──

export interface UserRes {
  id: number;
  username: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  userType: string;
  role: string;
  status: number;
  emailVerified: boolean;
  createdDate: string;
  verificationStatus?: string | null;
  verificationDocumentUrl?: string | null;
}

// ── Organizer verification ──

export interface OrganizerVerificationRes {
  id: number;
  username: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  verificationStatus: string;
  verificationDocumentUrl: string;
  verificationNote: string | null;
  createdDate: string;
  verifiedDate: string | null;
}

// ── Search / Pagination ──

export interface SearchFilter {
  searchValue?: string;
  page?: number;
  size?: number;
  fromDate?: string;
  toDate?: string;
}

export interface PaginatedResponse<T> {
  records: T[];
  total: number;
  current: number;
  size: number;
}

// ── Sidebar ──

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  roles?: string[];
}
