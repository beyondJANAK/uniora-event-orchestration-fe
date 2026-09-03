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
  "BOOKING_CONFIRMED",
  "BOOKING_CANCELLED",
  "PAYOUT_PROCESSED",
  "EVENT_APPROVED",
  "EVENT_REJECTED",
  "EVENT_CANCELLED",
  "REFUND_PROCESSED",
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

export type BroadcastTarget = "SINGLE_USER" | "ALL_CUSTOMERS" | "EVENT_STAFF";

export interface SendNotificationReq {
  userId?: number;
  target?: BroadcastTarget;
  eventId?: number;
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

export interface NavSection {
  /** Section header label — omit for the top unlabelled group */
  label?: string;
  items: NavItem[];
  /** Suppress the top border-divider that normally separates sections */
  noDivider?: boolean;
}

// ════════════════════════════════════════════════════════════════
//  Event Management Service
//  Note: backend booleans named isXxx (e.g. isActive, isFree) are
//  serialized by Jackson/Lombok with the "is" prefix stripped
//  (isActive -> "active", isFree -> "free"). These types use the
//  real wire field names, not the Java field names.
// ════════════════════════════════════════════════════════════════

export const EVENT_STATUSES = ["DRAFT", "PENDING_APPROVAL", "PUBLISHED", "SOLD_OUT", "ONGOING", "COMPLETED", "CANCELLED"] as const;
export type EventStatusType = (typeof EVENT_STATUSES)[number];

export const STAFF_STATUSES = ["INVITED", "ACCEPTED", "DECLINED", "ACTIVE", "REMOVED", "EXPIRED", "CANCELLED"] as const;
export type StaffStatusType = (typeof STAFF_STATUSES)[number];

export const EVENT_ROLES = ["VOLUNTEER", "GATE_KEEPER"] as const;
export type EventRoleType = (typeof EVENT_ROLES)[number];

export const IMAGE_TYPES = ["COVER", "GALLERY"] as const;
export type ImageTypeType = (typeof IMAGE_TYPES)[number];

// ── Master Data ──

export interface MasterDataReq {
  id?: number;
  name: string;
  description?: string;
  iconName?: string;
  colorCode?: string;
  displayOrder?: number;
}

export interface MasterDataRes {
  id: number;
  name: string;
  description: string | null;
  iconName: string | null;
  colorCode: string | null;
  displayOrder: number;
  active: boolean;
}

export interface CurrencyReq {
  id?: number;
  code: string;
  name: string;
  symbol?: string;
  default?: boolean;
}

export interface CurrencyRes {
  id: number;
  code: string;
  name: string;
  symbol: string | null;
  default: boolean;
  active: boolean;
}

// ── Venues ──

export interface VenueReq {
  id?: number;
  name: string;
  description?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  country: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  totalCapacity?: number;
  venueTypeId: number;
  contactPhone?: string;
  contactEmail?: string;
  websiteUrl?: string;
  coverImageId?: number;
  mapImageId?: number;
}

export interface VenueRes {
  id: number;
  name: string;
  description: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string | null;
  country: string;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  totalCapacity: number | null;
  venueTypeId: number | null;
  venueTypeName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  websiteUrl: string | null;
  coverImageId: number | null;
  mapImageId: number | null;
  organizerId: number;
  active: boolean;
  createdDate: string;
}

// ── Events ──

export interface EventReq {
  id?: number;
  title: string;
  shortDescription?: string;
  description?: string;
  eventTypeId: number;
  categoryId: number;
  venueId?: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  timezone?: string;
  maxCapacity?: number;
  coverImageId?: number;
  free?: boolean;
  public?: boolean;
  registrationOpensAt?: string;
  registrationClosesAt?: string;
  cancellationPolicy?: string;
  termsAndConditions?: string;
  contactEmail?: string;
  contactPhone?: string;
  websiteUrl?: string;
  currencyId?: number;
  tags?: string[];
}

export interface EventRes {
  id: number;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  eventTypeId: number;
  eventTypeName: string | null;
  categoryId: number;
  categoryName: string | null;
  venueId: number | null;
  venueName: string | null;
  organizerId: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  timezone: string | null;
  status: EventStatusType;
  maxCapacity: number | null;
  totalBooked: number;
  totalCheckedIn: number;
  coverImageId: number | null;
  featured: boolean;
  free: boolean;
  public: boolean;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  cancellationPolicy: string | null;
  termsAndConditions: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  websiteUrl: string | null;
  currencyId: number | null;
  currencyCode: string | null;
  cancellationReason: string | null;
  rejectionReason: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  active: boolean;
  tags: string[];
  createdDate: string;
}

export interface EventListRes {
  id: number;
  title: string;
  slug: string;
  shortDescription: string | null;
  eventTypeName: string | null;
  categoryName: string | null;
  venueName: string | null;
  city: string | null;
  startDate: string;
  endDate: string;
  status: EventStatusType;
  coverImageId: number | null;
  featured: boolean;
  free: boolean;
  totalBooked: number;
  maxCapacity: number | null;
  createdDate: string;
}

export interface CancelEventReq {
  reason: string;
}

export interface MyEventsFilterReq extends SearchFilter {
  status?: string;
}

// ── Public event discovery ──

export interface EventSearchReq extends SearchFilter {
  categoryId?: number;
  eventTypeId?: number;
  city?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  isFree?: boolean;
  isFeatured?: boolean;
  organizerId?: number;
  sortBy?: "PRICE" | "POPULARITY";
}

export interface PublicEventListRes {
  id: number;
  title: string;
  slug: string;
  shortDescription: string | null;
  eventTypeName: string | null;
  categoryName: string | null;
  venueName: string | null;
  city: string | null;
  startDate: string;
  endDate: string;
  coverImageId: number | null;
  featured: boolean;
  free: boolean;
  minPrice: number | null;
  organizerName?: string | null;
  organizerId?: number | null;
  organizerProfileImageId?: number | null;
}

export interface PublicEventDetailRes {
  id: number;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  eventTypeName: string | null;
  categoryName: string | null;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  timezone: string | null;
  status: EventStatusType;
  coverImageId: number | null;
  featured: boolean;
  free: boolean;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  cancellationPolicy: string | null;
  termsAndConditions: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  websiteUrl: string | null;
  currencyCode: string | null;
  tags: string[];
  venue: VenueRes | null;
  tickets: TicketTypeRes[];
  schedule: EventScheduleRes[];
  faqs: EventFaqRes[];
  images: EventImageRes[];
}

export interface AdminEventFilterReq extends SearchFilter {
  status?: string;
}

export interface ForceStatusChangeReq {
  status: string;
  reason: string;
}

// ── Ticket Types ──

export interface TicketTypeReq {
  id?: number;
  name: string;
  description?: string;
  ticketCategoryId: number;
  price: number;
  currencyId?: number;
  totalQuantity: number;
  seatTypeId?: number;
  sectionName?: string;
  saleStartDate?: string;
  saleEndDate?: string;
  minPerOrder?: number;
  maxPerOrder?: number;
  displayOrder?: number;
}

export interface TicketTypeRes {
  id: number;
  eventId: number;
  name: string;
  description: string | null;
  ticketCategoryId: number;
  ticketCategoryName: string | null;
  price: number;
  currencyId: number | null;
  currencyCode: string | null;
  totalQuantity: number;
  soldQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  soldOut: boolean;
  seatTypeId: number | null;
  seatTypeName: string | null;
  sectionName: string | null;
  saleStartDate: string | null;
  saleEndDate: string | null;
  minPerOrder: number;
  maxPerOrder: number;
  displayOrder: number;
  active: boolean;
}

export interface TicketSummaryRes {
  totalCapacity: number;
  totalSold: number;
  totalReserved: number;
  totalAvailable: number;
  breakdown: TicketTypeRes[];
}

// ── Event Images ──

export interface EventImageItemReq {
  storedObjectId: number;
  imageType: ImageTypeType;
  displayOrder?: number;
  caption?: string;
}

export interface AddEventImagesReq {
  images: EventImageItemReq[];
}

export interface ReorderImagesReq {
  imageIds: number[];
}

export interface EventImageRes {
  id: number;
  eventId: number;
  storedObjectId: number;
  imageType: ImageTypeType;
  displayOrder: number;
  caption: string | null;
  active: boolean;
}

// ── Event Schedule ──

export interface EventScheduleReq {
  id?: number;
  title: string;
  description?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  locationDetail?: string;
  speakerName?: string;
  speakerTitle?: string;
  speakerImageId?: number;
  displayOrder?: number;
}

export interface EventScheduleRes {
  id: number;
  eventId: number;
  title: string;
  description: string | null;
  sessionDate: string;
  startTime: string;
  endTime: string;
  locationDetail: string | null;
  speakerName: string | null;
  speakerTitle: string | null;
  speakerImageId: number | null;
  displayOrder: number;
  active: boolean;
}

// ── Event FAQs ──

export interface EventFaqReq {
  id?: number;
  question: string;
  answer: string;
  displayOrder?: number;
}

export interface EventFaqRes {
  id: number;
  eventId: number;
  question: string;
  answer: string;
  displayOrder: number;
  active: boolean;
}

// ── Event Staff ──

export interface EventStaffReq {
  email: string;
  phone?: string;
  fullName: string;
  eventRole: EventRoleType;
  assignmentNote?: string;
  canScanTickets?: boolean;
}

export interface RemoveStaffReq {
  reason: string;
}

export interface SearchStaffUserReq {
  searchValue: string;
}

export interface UpdateAssignmentDatesReq {
  assignmentStartAt: string | null;
  assignmentEndAt: string | null;
}

export interface UpdateAssignmentRoleReq {
  eventRole: EventRoleType;
  assignmentNote?: string;
}

export interface EventStaffRes {
  id: number;
  eventId: number;
  staffIdentityId: number;
  fullName: string;
  email: string;
  phone: string | null;
  eventRole: EventRoleType;
  assignmentNote: string | null;
  status: StaffStatusType;
  assignmentStartAt: string | null;
  assignmentEndAt: string | null;
  assignedDate: string | null;
  respondedAt: string | null;
  removedAt: string | null;
  removalReason: string | null;
  active: boolean;
  canScanTickets: boolean;
}

export interface StaffConflictRes {
  eventTitle: string;
  startDate: string;
  endDate: string;
}

export type TaskStatusType = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface VolunteerTaskReq {
  title: string;
  description?: string;
  dueAt?: string | null;
  assignedToStaffId?: number | null;
}

export interface UpdateTaskStatusReq {
  status: TaskStatusType;
}

export interface VolunteerTaskRes {
  id: number;
  eventId: number;
  eventTitle: string | null;
  title: string;
  description: string | null;
  dueAt: string | null;
  assignedToStaffId: number | null;
  assignedToName: string | null;
  status: TaskStatusType;
  completedAt: string | null;
  createdDate: string;
}

export interface StaffIdentityRes {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  createdDate: string;
  totalAssignments: number;
  history?: EventStaffRes[];
}

export interface ScanTicketReq {
  bookingNumber: string;
}

export interface ScanTicketRes {
  bookingNumber: string;
  contactName: string;
  contactEmail: string;
  eventTitle: string;
  alreadyCheckedIn: boolean;
  checkedInAt: string | null;
  status: string;
}

export interface SearchStaffUserRes {
  found: boolean;
  staffIdentityId: number | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  conflicts: StaffConflictRes[];
}

export interface StaffAccessInfoRes {
  staffId: number;
  eventTitle: string;
  eventStartDate: string;
  eventEndDate: string;
  venueName: string | null;
  eventRole: EventRoleType;
  fullName: string;
  status: StaffStatusType;
  expired: boolean;
}

// ── Staff OTP Login ──

export interface RequestOtpReq {
  email: string;
}

export interface VerifyOtpReq {
  email: string;
  otp: string;
}

export interface StaffAssignmentRes {
  eventStaffId: number;
  eventId: number;
  eventTitle: string | null;
  eventRole: EventRoleType;
  status: StaffStatusType;
  validFrom: string | null;
  validTo: string | null;
  currentlyValid: boolean;
  canScanTickets: boolean;
}

export interface StaffSessionRes {
  token: string;
  staffIdentityId: number;
  fullName: string;
  email: string;
  assignments: StaffAssignmentRes[];
}

// ── Event Analytics ──

export interface TicketBreakdownRes {
  ticketTypeName: string;
  category: string | null;
  price: number;
  sold: number;
  total: number;
  revenue: number;
}

export interface StatusBreakdownRes {
  confirmed: number;
  cancelled: number;
  checkedIn: number;
}

export interface EventAnalyticsSummaryRes {
  totalCapacity: number;
  totalBooked: number;
  totalCheckedIn: number;
  totalRevenue: number;
  staffCount: number;
  ticketBreakdown: TicketBreakdownRes[];
  statusBreakdown: StatusBreakdownRes;
}

export interface TicketTypeCheckinRes {
  name: string;
  checkedIn: number;
  total: number;
}

export interface CheckinStatsRes {
  checkinRate: number;
  peakHour: string | null;
  byTicketType: TicketTypeCheckinRes[];
}

// ── Bookings & Payments ──

export const BOOKING_STATUSES = ["PENDING_PAYMENT", "CONFIRMED", "EXPIRED", "CANCELLED", "REFUNDED"] as const;
export type BookingStatusType = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_GATEWAYS = ["ESEWA", "KHALTI"] as const;
export type PaymentGatewayType = (typeof PAYMENT_GATEWAYS)[number];

export const PAYOUT_METHODS = ["BANK", "ESEWA", "KHALTI"] as const;
export type PayoutMethodType = (typeof PAYOUT_METHODS)[number];

export interface BookingItemReq {
  ticketTypeId: number;
  quantity: number;
}

export interface CreateBookingReq {
  eventId: number;
  items: BookingItemReq[];
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  promoCode?: string;
}

export interface InitiatePaymentReq {
  gateway: PaymentGatewayType;
}

export interface BookingItemRes {
  id: number;
  ticketTypeId: number;
  ticketTypeNameSnapshot: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface PaymentRes {
  id: number;
  gateway: PaymentGatewayType;
  status: string;
  amount: number;
  gatewayRef: string | null;
  verifiedAt: string | null;
  failureReason: string | null;
}

export interface BookingRes {
  id: number;
  bookingNumber: string;
  eventId: number;
  eventTitle: string | null;
  status: BookingStatusType;
  totalAmount: number;
  platformFeeAmount: number | null;
  organizerNetAmount: number | null;
  currencyCode: string | null;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  expiresAt: string | null;
  createdDate: string;
  cancelledAt: string | null;
  cancelledReason: string | null;
  checkedInAt: string | null;
  discountCode: string | null;
  discountAmount: number | null;
  items: BookingItemRes[];
  latestPayment: PaymentRes | null;
}

export interface BookingListRes {
  id: number;
  bookingNumber: string;
  eventId: number;
  eventTitle: string | null;
  contactName: string;
  contactEmail: string;
  totalAmount: number;
  status: BookingStatusType;
  createdDate: string;
  cancelledAt: string | null;
  cancelledReason: string | null;
  refundedAt: string | null;
  refundNote: string | null;
  paymentConfirmed: boolean;
  payoutId: number | null;
  refundAccountType: string | null;
  refundBankName: string | null;
  refundAccountHolderName: string | null;
  refundAccountNumber: string | null;
  refundWalletId: string | null;
}

export interface CancelBookingReq {
  reason?: string;
  refundAccountType?: string;
  refundBankName?: string;
  refundAccountHolderName?: string;
  refundAccountNumber?: string;
  refundWalletId?: string;
}

export interface MarkRefundedReq {
  note?: string;
}

export interface InitiatePaymentRes {
  bookingId: number;
  paymentId: number;
  gateway: PaymentGatewayType;
  formUrl: string | null;
  formFields: Record<string, string> | null;
  paymentUrl: string | null;
}

export interface ReceiptRes {
  bookingNumber: string;
  eventTitle: string;
  eventStartDate: string;
  eventStartTime: string;
  venueName: string | null;
  venueCity: string | null;
  items: BookingItemRes[];
  totalAmount: number;
  currencyCode: string | null;
  paymentGateway: string;
  paymentRef: string | null;
  paidAt: string | null;
  contactName: string;
  contactEmail: string;
}

export interface SubmitFeedbackReq {
  rating: number;
  comment?: string;
}

export interface FeedbackRes {
  id: number;
  eventId: number;
  customerName: string;
  rating: number;
  comment: string | null;
  createdDate: string;
}

export interface FeedbackSummaryRes {
  averageRating: number;
  totalCount: number;
}

export interface OrganizerRevenueSummaryRes {
  grossRevenue: number;
  totalPlatformFee: number;
  netEarnings: number;
  pendingPayoutAmount: number;
  paidOutAmount: number;
  confirmedBookingCount: number;
}

export interface PayoutAccountReq {
  payoutMethod: PayoutMethodType;
  bankName?: string;
  accountHolderName?: string;
  accountNumber?: string;
  walletId?: string;
}

export interface PayoutAccountRes {
  organizerId: number;
  payoutMethod: PayoutMethodType | null;
  bankName: string | null;
  accountHolderName: string | null;
  accountNumber: string | null;
  walletId: string | null;
}

export interface PlatformSettingReq {
  commissionPercentage: number;
}

export interface PlatformSettingRes {
  commissionPercentage: number;
}

export interface RecordPayoutReq {
  note?: string;
}

export interface PayoutRes {
  id: number;
  amount: number;
  bookingCount: number;
  note: string | null;
  paidAt: string;
}

export interface OrganizerEarningsRes {
  organizerId: number;
  pendingAmount: number;
  pendingBookingCount: number;
  payoutHistory: PayoutRes[];
  payoutAccount: PayoutAccountRes | null;
  hasUncompletedEvents: boolean;
}

export interface AdminBookingFilterReq extends SearchFilter {
  status?: string;
}

// ── Sales Trend ──

export interface SalesTrendPointRes {
  date: string;
  ticketsSold: number;
  revenue: number;
}

// ── Reporting ──

export interface PlatformOverviewRes {
  totalEvents: number;
  publishedEvents: number;
  completedEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  refundedBookings: number;
  totalGrossRevenue: number;
  totalPlatformFees: number;
  totalOrganizerPayouts: number;
  pendingOrganizerEarnings: number;
  totalPayouts: number;
}

export interface MonthlyRevenueRes {
  month: string;
  bookingCount: number;
  grossRevenue: number;
  platformFees: number;
  organizerNet: number;
}

export interface TopEventRes {
  eventId: number;
  eventTitle: string;
  organizerName: string | null;
  confirmedBookings: number;
  grossRevenue: number;
  platformFees: number;
}

export interface CategoryBreakdownRes {
  categoryName: string;
  eventCount: number;
  bookingCount: number;
  revenue: number;
}

export interface BookingStatusBreakdownRes {
  status: string;
  count: number;
}

// ── Dashboard ──

export interface DashboardStatusBreakdown {
  status: string;
  count: number;
}

export interface DashboardMonthlyTrend {
  month: string;
  bookingCount: number;
  grossRevenue: number;
  platformFees: number;
}

export interface DashboardTopEvent {
  eventId: number;
  eventTitle: string;
  confirmedBookings: number;
  grossRevenue: number;
}

export interface AdminDashboardRes {
  totalEvents: number;
  activeEvents: number;
  completedEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  totalRevenue: number;
  platformFees: number;
  pendingPayouts: number;
  eventsByStatus: DashboardStatusBreakdown[];
  monthlyTrend: DashboardMonthlyTrend[];
  topEvents: DashboardTopEvent[];
}

export interface OrganizerDashboardRes {
  totalEvents: number;
  activeEvents: number;
  completedEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  grossRevenue: number;
  platformFees: number;
  netRevenue: number;
  pendingPayout: number;
  eventsByStatus: DashboardStatusBreakdown[];
  monthlyTrend: DashboardMonthlyTrend[];
  topEvents: DashboardTopEvent[];
}

// ── Report Tables ──

export interface ReportFilterReq {
  searchValue?: string;
  status?: string;
}

export interface EventReportRow {
  eventId: number;
  title: string;
  status: string;
  categoryName: string;
  eventTypeName: string;
  organizerName: string | null;
  startDate: string;
  endDate: string;
  city: string | null;
  confirmedBookings: number;
  grossRevenue: number;
  platformFees: number;
  organizerNet: number;
}

export interface BookingReportRow {
  bookingId: number;
  bookingNumber: string;
  eventTitle: string;
  customerName: string;
  customerEmail: string;
  status: string;
  totalAmount: number;
  platformFeeAmount: number;
  organizerNetAmount: number;
  createdDate: string;
}

export interface RevenueReportRow {
  month: string;
  confirmedBookings: number;
  grossRevenue: number;
  platformFees: number;
  organizerNet: number;
}

export interface PayoutReportRow {
  id: number;
  organizerId: number;
  organizerName: string | null;
  amount: number;
  bookingCount: number;
  note: string | null;
  paidAt: string;
}

// ── Discount Codes ──

export type DiscountCodeType = "PERCENTAGE" | "FIXED";

export interface CreateDiscountCodeReq {
  code: string;
  eventId?: number | null;
  type: DiscountCodeType;
  value: number;
  maxUses?: number | null;
  validFrom?: string | null;
  validTo?: string | null;
}

export interface DiscountCodeRes {
  id: number;
  code: string;
  eventId: number | null;
  eventTitle: string | null;
  type: DiscountCodeType;
  value: number;
  maxUses: number | null;
  usedCount: number;
  validFrom: string | null;
  validTo: string | null;
  active: boolean;
  createdDate: string;
}

export interface ValidateDiscountRes {
  code: string;
  discountAmount: number;
  finalAmount: number;
  description: string;
}

// ── Ticket Transfer ──

export interface TransferBookingReq {
  newName: string;
  newEmail: string;
  newPhone?: string;
}

// ── Waitlist ──

export type WaitlistStatus = "WAITING" | "NOTIFIED" | "CONVERTED" | "CANCELLED";

export interface WaitlistEntryRes {
  id: number;
  eventId: number;
  eventTitle: string | null;
  eventSlug: string | null;
  position: number;
  status: WaitlistStatus;
  notifiedAt: string | null;
  createdDate: string;
}

// ── Audit Logs ──

export type AuditAction = "INSERT" | "UPDATE" | "DELETE" | "TRUNCATE";

export interface AuditLogRes {
  id: string;
  tableName: string;
  referenceId: string;
  relId: string | null;
  action: AuditAction;
  actionBy: string | null;
  actionDate: string;
  txid: number | null;
  applicationName: string | null;
  ipAddress: string | null;
  rowData: Record<string, unknown> | null;
  changedFields: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
}

export interface AuditLogFilterReq {
  searchValue?: string;
  action?: AuditAction | null;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
}

export interface AuditLogHistoryFilterReq {
  tableName: string;
  referenceId: string;
  page?: number;
  size?: number;
}

// ── Event Chat Room ──

export type ChatSenderType = "ORGANIZER" | "STAFF" | "SYSTEM";

export interface ChatReactionRes {
  emoji: string;
  count: number;
  reactorKeys: string[];
}

export interface ChatMessageRes {
  id: number;
  eventId: number;
  senderType: ChatSenderType;
  senderRefId: number | null;
  senderName: string;
  content: string;
  createdDate: string;
  replyToId?: number | null;
  replyToSenderName?: string | null;
  replyToContent?: string | null;
  attachmentId?: number | null;
  attachmentName?: string | null;
  attachmentType?: string | null;
  attachmentSize?: number | null;
  edited?: boolean;
  deleted?: boolean;
  reactions?: ChatReactionRes[];
}

export interface ChatHistoryReq {
  beforeMessageId?: number | null;
  size?: number;
}

export interface ChatUnreadRes {
  eventId: number;
  unreadCount: number;
}

// seenUpToId is "seen by everyone else" (not a per-viewer receipt) - see backend ChatSeenRes.
export interface ChatSeenRes {
  eventId: number;
  seenUpToId: number;
}

// Voice channel (WebRTC signaling over the same WebSocket as chat - see lib/use-event-room.ts).
export interface CallParticipantRes {
  type: ChatSenderType;
  refId: number | null;
  name: string;
}
