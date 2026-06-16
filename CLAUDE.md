# CLAUDE.md — Uniora Admin Portal (Frontend)

## Project Overview

Next.js admin panel for the Uniora Event Orchestration platform. Admin-only interface for user management, organizer verification, and system administration. Connects to a Spring Boot microservice backend through an API gateway.

## Tech Stack

- Next.js 16.x (App Router, Turbopack)
- TypeScript (strict)
- Custom CSS (no Tailwind, no component libraries)
- No external UI dependencies — all components hand-built

## Backend Connection

```
Frontend (:3000) → Gateway (:8080) → Auth Service (:8090)
```

Gateway strips the `/auth` prefix before forwarding. All API calls go to `http://localhost:8080/auth/api/v1/...`.

Environment variable: `NEXT_PUBLIC_API_URL=http://localhost:8080` (in `.env.local`)

## Project Structure

```
├── app/
│   ├── globals.css              # Complete design system — warm stone palette, dark sidebar
│   ├── layout.tsx               # Root layout: AuthProvider + ToastProvider
│   ├── page.tsx                 # Redirect → /login or /dashboard
│   ├── login/page.tsx           # Admin login page
│   └── (dashboard)/             # Route group — all protected pages
│       ├── layout.tsx           # Sidebar + Header + auth guard
│       ├── dashboard/page.tsx   # Stats overview
│       ├── users/page.tsx       # User CRUD with search, pagination, modals
│       ├── organizers/page.tsx  # Organizer verification with status filter
│       ├── settings/page.tsx    # Change password
│       ├── events/page.tsx      # Placeholder
│       ├── bookings/page.tsx    # Placeholder
│       └── reports/page.tsx     # Placeholder
├── components/
│   ├── icon.tsx                 # SVG icon component (hand-crafted paths, no library)
│   ├── sidebar.tsx              # Left navigation, collapsible, mobile responsive
│   ├── header.tsx               # Top bar with user dropdown
│   ├── modal.tsx                # Reusable modal with ESC close, overlay click
│   └── toast.tsx                # Toast notification system (success/error/info)
├── lib/
│   ├── types.ts                 # TypeScript types matching exact backend DTOs
│   ├── api.ts                   # API client with JWT refresh, URN/deviceId headers
│   ├── auth-context.tsx         # React context for auth state (login/logout/user)
│   └── navigation.ts            # Sidebar menu items
├── middleware.ts                 # Placeholder (auth guard is client-side in layout)
└── .env.local                   # NEXT_PUBLIC_API_URL
```

## API Client (`lib/api.ts`)

### Headers sent with every request
```
URN: <crypto.randomUUID()>       # Required by backend AuthInterceptor
deviceId: WEB_ADMIN_PORTAL       # Must start with "WEB_" or "MBL_"
Content-Type: application/json
Authorization: Bearer <token>    # When authenticated
```

### Request body pattern
Backend expects `GlobalApiReq<T>` wrapper: `{ data: T }` for most endpoints.
Exception: `LogoutReq` is sent without wrapper.

### Response pattern
Backend returns `GlobalApiRes<T>`: `{ success, message, data, statusCode }`
Paginated endpoints return `data` as `PaginatedRes<T>`: `{ content[], page, size, totalPages, totalElements }`

### Token refresh
On 401 response, the client:
1. Calls `/auth/api/v1/refresh-token` with the stored refresh token
2. Updates stored tokens
3. Retries the original request
4. Concurrent requests queue behind the refresh (lock pattern)
5. If refresh fails → clear tokens, redirect to `/login`

### API methods

```typescript
// Auth (no auth required except changePassword)
authApi.login(username, password)
authApi.register(data: RegisterReq)
authApi.logout()
authApi.changePassword(data: ChangePasswordReq)

// Admin (auth required)
adminApi.getUsers(filter: SearchFilter)              // POST /admin/users
adminApi.getUser(id)                                 // GET  /admin/users/{id}
adminApi.changeRole(data: ChangeRoleReq)             // PATCH /admin/change-role
adminApi.toggleStatus(id)                            // PATCH /admin/users/{id}/toggle-status
adminApi.deleteUser(id)                              // DELETE /admin/users/{id}
adminApi.resetPassword(data: ResetPasswordReq)       // PATCH /admin/users/reset-password
adminApi.getOrganizers(filter: OrganizersFilterReq)  // POST /admin/organizers/pending
adminApi.getOrganizer(id)                            // GET  /admin/organizers/{id}
adminApi.toggleOrganizerApproval(data)               // POST /admin/organizers/approval
```

## Design System (`globals.css`)

### Color palette (CSS variables)
- **Background:** warm stone tones (`--bg: #fafaf8`, `--bg-subtle: #f3f2ee`)
- **Sidebar:** deep charcoal (`--sidebar-bg: #1a1815`)
- **Accent:** amber (`--accent: #d97706`)
- **Text:** dark brown-black (`--text: #1a1815`, `--text-secondary: #6b6660`)
- **Status colors:** success green, error red, info blue, warning amber

### Typography
- Font: "DM Sans" (Google Fonts, loaded in globals.css)
- Base: 15px, -webkit-font-smoothing: antialiased

### Component classes
- `.btn`, `.btn--primary`, `.btn--outline`, `.btn--danger`, `.btn--success`, `.btn--sm`, `.btn--loading`
- `.card`, `.card__header`, `.card__body`
- `.form-group`, `.form-input`, `.form-select`, `.form-row`
- `.table`, `.table-wrap`, `.badge`, `.badge--active/inactive/pending/verified/rejected`
- `.sidebar`, `.topbar`, `.page`, `.stats-grid`, `.stat-card`
- `.modal`, `.modal-overlay`, `.toast`, `.toast-container`
- `.tabs`, `.tabs__tab`, `.tabs__tab--active`
- `.search-bar`, `.toolbar`, `.pagination`
- `.empty-state`, `.skeleton` (loading shimmer)
- `.actions-menu`, `.actions-trigger` (row action dropdowns)

### Responsive breakpoints
- `≤1024px`: sidebar collapses to overlay, topbar full-width
- `≤640px`: single-column forms, stacked toolbar, hidden profile name

## Component Patterns

### Pages
- Wrapped in `.page` div
- Header: `.page__header-row` with title + actions
- Content: `.card` with toolbar, table, and pagination
- Modals for create/edit/delete/view operations

### Data tables
- Skeleton loading (5 rows of shimmer)
- Empty state with icon + message
- Row action dropdown (view, edit, toggle, delete)
- Pagination bar: "Showing X–Y of Z" + prev/next

### Search
- Debounced (400ms) — resets page to 1
- Search bar with icon prefix

### Pagination
- `PaginatedRes<T>` from backend: `content`, `page`, `size`, `totalPages`, `totalElements`
- Frontend tracks `page` state, passes to API calls
- Prev/Next buttons, disabled at boundaries

### Modals
- `<Modal open={} onClose={} title="" width="">` — reusable
- Confirm dialogs: `.confirm-dialog__message` + `.confirm-dialog__actions`
- Form modals: standard form groups inside modal body

## Auth Flow

1. Login page sends credentials → receives `AuthRes` with tokens + user info
2. Tokens stored in `localStorage` (accessToken, refreshToken)
3. User object stored in `localStorage` as JSON
4. `AuthProvider` hydrates from localStorage on mount
5. `(dashboard)/layout.tsx` checks auth state — redirects to `/login` if not authenticated
6. Logout: calls backend logout endpoint, clears localStorage, redirects to `/login`

## Key TypeScript Types

```typescript
// Maps to backend UserType enum
type UserType = "SUPER_ADMIN" | "EVENT_ORGANIZER" | "EVENT_MANAGER" | "CUSTOMER" | "VOLUNTEER" | "TICKET_INSPECTOR"

// Maps to backend VerificationStatus enum
type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED"

// User status is returned as string from backend mapper: "ACTIVE" | "INACTIVE" | "DELETED"
```

## Important Notes

- **GET with body doesn't work in browsers.** List/search endpoints must use POST. The backend's `@GetMapping` + `@RequestBody` pattern is incompatible with browser `fetch()`.
- **No Tailwind.** All styles are vanilla CSS with BEM-like naming and CSS variables. Don't add Tailwind classes.
- **No component libraries.** Don't add MUI, Ant Design, shadcn, etc. All UI is custom-built.
- **Icons are inline SVG paths** in `components/icon.tsx`. Add new icons by adding path data to the `d` record.
- **Document references** are stored as `Long` IDs. To view/download a document, call the document-service: `GET /document/api/v1/download/{id}`.
- **Toast notifications** use `useToast()` hook: `toast("message", "success" | "error" | "info")`.
- **Sidebar navigation** is defined in `lib/navigation.ts`. All admin roles see all menu items currently.
