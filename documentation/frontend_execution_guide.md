# Frontend Execution & Implementation Guide
**Project:** Bangla Department Library, Rajshahi College  
**Prerequisite Status:** Backend API & `proxy.ts` complete; `FRONTEND_PRD.md` approved  
**Target Architecture:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, Better-Auth React Client, Zod, TanStack Query, Zustand, Motion  
**Companion Docs:** [FRONTEND_PRD.md](./FRONTEND_PRD.md), [BACKEND_PRD.md](./BACKEND_PRD.md), [BACKEND_EXECUTION_GUIDE.md](./BACKEND_EXECUTION_GUIDE.md)

---

## 1. Golden Rule of Build Order

Never start with dashboard charts or isolated pages. Build the frontend from the inside out so every portal shares the same auth client, API error handling, design tokens, role shells, and URL-synced table/form primitives:

1. **Layer 1:** Backend contract alignment (`next.config.ts`, `book.schema.ts` coercion, `mustChangePassword` completion endpoint, optional `GET /api/admin/employees`), design tokens, and typography (`app/layout.tsx`, `app/globals.css`)
2. **Layer 2:** Client infrastructure (`lib/auth-client.ts`, `lib/api-client.ts`, `lib/format.ts`, shared TypeScript types)
3. **Layer 3:** Reusable UI primitives (`components/ui/*`) and role-based App Shell (`components/layout/*`, notification bell)
4. **Layer 4:** Authentication & root routing (`/`, `/sign-in`, `/forgot-password`, `/reset-password`, `/verify-email`, `/change-password`, `/unauthorized`)
5. **Layer 5:** Portals in operational dependency order: **Student Portal → Employee Desk → Admin Core Operations → Admin Lifecycle & Analytics**
6. **Layer 6:** Cross-role E2E verification, responsiveness, accessibility, and build checks

[FRONTEND_PRD.md](./FRONTEND_PRD.md) is the source of truth for routes, role permissions, screen specifications, and error mappings.

---

## 2. Pre-Flight Setup & Backend Contract Alignment

Resolve the integration items noted in `FRONTEND_PRD.md` Section 8 before building UI screens:

- [x] **Next.js Image Configuration (`next.config.ts`):**
  - Add `images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] }` so book covers and avatars render via `next/image`.
- [x] **Query Parameter Coercion (`lib/validations/book.schema.ts`):**
  - Update `bookListSchema.year` to `z.coerce.number().int().min(1).max(4).optional()` so `?year=2` from URL search params validates cleanly.
- [x] **First-Login Password Completion Endpoint:**
  - Verify or add an authenticated server endpoint/action called after Better-Auth `changePassword` succeeds on `/change-password` to set `User.mustChangePassword = false` in Prisma and refresh the session.
- [x] **Employee Directory Listing (`GET /api/admin/employees`):**
  - Add paginated `GET /api/admin/employees` (`ADMIN` only) returning `EmployeeProfile` + `User` (`id`, `name`, `email`, `status`, `banned`, `createdAt`) if `/admin/employees` includes an employee management table.
- [x] **UI Dependencies (`package.json`):**
  - Install icon library (e.g. `lucide-react`) and chart library if desired (e.g. `recharts` or lightweight SVG charts) before starting Layer 3.
- [ ] **Motion Dependency (`package.json`):**
  - Install `motion` for client-side UI animation and transition primitives.
  - Import React animation APIs from `motion/react` rather than adding a second animation library.
  - The dependency is frontend-only and does not require a backend API, Prisma schema, or route-handler change.
- [x] **Server & Client State Dependencies (`package.json`):**
  - Install `@tanstack/react-query` for API server-state caching, background refetching, loading/error states, mutations, and invalidation.
  - Install `zustand` for small, explicit global client-only state that must be shared across components.
  - Both libraries are now application dependencies and will be wired during frontend implementation.
- [x] **Next.js 16 Docs Check:**
  - Review `node_modules/next/dist/docs/` for Next.js 16 conventions (async `searchParams` / `params` in Server Components, `proxy.ts` behavior) before writing layouts and pages.

---

## 3. Step-by-Step Execution Checklist

### Phase 1: Design Tokens, Typography & Global Styles

- [x] Update [app/layout.tsx](../app/layout.tsx):
  - Set `<title>` / metadata for **Bangla Department Library — Rajshahi College**.
  - Load `Geist`, `Geist_Mono`, and a Bengali script font (`Noto_Sans_Bengali` or `Hind_Siliguri`) via `next/font/google`.
  - Expose font CSS variables on `<html>` so Bangla book titles/authors render cleanly alongside Latin UI.
- [x] Update [app/globals.css](../app/globals.css):
  - Define Tailwind v4 `@theme inline` tokens for the scholarly archive palette:
    - Surface & background (`#FAF8F5` warm parchment, `#FFFFFF` card, dark mode equivalents)
    - Primary emerald (`#0F5132`), hover/soft tints
    - Semantic status colors (amber due-soon, crimson overdue/blocked, indigo graduated, slate neutral)
    - Font stacks (`--font-sans` including Bengali fallback, `--font-mono`).

### Phase 2: Core Client Infrastructure (`lib/`)

Create these modules before building any pages:

- [x] **`lib/auth-client.ts`** — Initialize `createAuthClient()` from `better-auth/react` (plus `adminClient` plugin if needed for session typing). Export `useSession`, `signIn`, `signOut`, `forgetPassword`, `resetPassword`, `changePassword`.
- [x] **`lib/api-client.ts`** — Typed `apiFetch<T>(path, options?)`:
  - Normalizes `{ error, code, details }` into a `ClientApiError` class (`UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, `POLICY_VIOLATION`, `INTERNAL_ERROR`).
  - Redirects to `/sign-in` on `401`.
  - Handles `204 No Content` (e.g. `DELETE /api/books/:id`) safely without `response.json()` errors.
  - Supports `multipart/form-data` for `POST /api/upload/cover` without forcing `Content-Type: application/json`.
- [x] **`lib/types/api.ts`** — Shared response & pagination types:
  - `PaginatedResponse<T>` (`{ data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } }`)
  - Domain DTOs matching Prisma includes (`BookListItem`, `BookDetail`, `BorrowRequestItem`, `LoanItem`, `FineItem`, `StudentListItem`, `NotificationItem`, `AuditLogItem`, `LibrarySettingsDTO`, dashboard analytics DTOs).
- [x] **`lib/format.ts`** — Formatting helpers:
  - Date/time formatting in `Asia/Dhaka` (`UTC+6`), relative due-date countdown (`Due in 2 days`, `3 days overdue`).
  - Currency formatting (`৳` with `tabular-nums`).
  - Academic year labels (`1st Year`, `2nd Year`, `3rd Year`, `4th Year`).
  - Strict ISO 8601 string serializer (`date.toISOString()`) for endpoints validated by `isoDateSchema`.
- [x] **`lib/navigation.ts`** — Role-specific sidebar navigation definitions for `STUDENT`, `EMPLOYEE`, and `ADMIN`.
- [x] **TanStack Query infrastructure** — Add a shared `QueryClient` and `QueryClientProvider` at the appropriate client boundary, then centralize query-key factories in `lib/query-keys.ts` or an equivalent module.
  - Use `useQuery` for API reads and `useMutation` for API writes.
  - Use `apiFetch` from `lib/api-client.ts` as the request layer inside query/mutation functions.
  - Use typed query keys and narrow invalidation for the affected resource(s), rather than refreshing the whole application.
  - Preserve URL-synced filters and pagination as query variables; do not duplicate those values as Zustand state.
- [x] **Zustand client-state infrastructure** — Add stores only for shared client-only state, such as transient modal/drawer state or a multi-step workflow that must survive component boundaries.
  - Keep server data, API cache, auth/session state, and URL state out of Zustand.
  - Prefer small stores and selector hooks; avoid storing derived values that TanStack Query already provides.
  - Do not use Zustand as a replacement for React context, component-local state, or Next.js `searchParams` where those are the better fit.
- [ ] **Motion infrastructure** — Add reusable, accessibility-aware animation primitives for shared UI transitions.
  - Use `motion/react` components only in Client Components.
  - Prefer shared motion variants/presets over repeated inline animation settings.
  - Respect `prefers-reduced-motion`; provide non-animated or reduced-distance alternatives.
  - Motion must not delay, block, or change the meaning of authentication, validation, destructive confirmations, or server-state updates.
- [ ] **Motion integration scope** — Apply motion selectively to page entry, cards/lists, drawers/modals, notification popovers, buttons, loading/error transitions, and status changes.
  - Do not animate every element, continuously loop UI motion, or animate large page regions unnecessarily.
  - Do not use motion as a substitute for loading, empty, error, focus, or accessibility states.
- [x] **Student Portal migrated to TanStack Query** — Student overview, catalog, book detail, requests, loans, and fines use TanStack Query for API reads and mutations.
  - Catalog filters and pagination remain URL-owned and are supplied as query variables.
  - Borrow-request and cancel-request mutations invalidate affected request, loan, and overview queries.
  - Zustand remains unnecessary for these server-owned data flows.
- [x] **Notification components migrated to TanStack Query** — `NotificationBell` and `NotificationInbox` use `useQuery` for reads and `useMutation` for mark-read actions.
  - Notification queries use centralized keys from `lib/query-keys.ts`.
  - Mark-read mutations invalidate the shared notification query scope so unread counts and inbox data stay synchronized.
  - Zustand is not required for notification state because all notification data is server state.
- [x] **Employee Portal migrated to TanStack Query** — Employee overview, request queue, loans desk, fines desk, catalog, and book detail use TanStack Query for API reads and mutations.
  - URL filters and pagination remain query variables.
  - Request, loan, fine, and dashboard mutations invalidate affected server-state scopes.
  - Shared notification components continue to use their centralized notification query keys.
- [x] **Admin core operations migrated to TanStack Query** — Admin books, students, employees, request/loan/fine desks, and settings now use TanStack Query for API reads and mutations.
- [x] **Remaining Admin and auth flows migrated to TanStack Query** — Admin analytics, promotions, graduated purge, announcements, audit logs, and email verification now use TanStack Query where applicable.

### Phase 3: Shared UI Kit & App Shell (`components/`)

- [x] **`components/ui/` primitives:**
  - `Button`, `Input`, `Textarea`, `Select`, `Checkbox` with `aria-invalid` and inline field error support
  - `Card`, `Badge` / `StatusBadge` (unified color + icon mapping for `StudentStatus`, `RequestStatus`, `LoanStatus`, `FineStatus`, `BookCopyStatus`)
  - `Modal` / `Drawer` (keyboard Escape close, focus management, backdrop click)
  - `ConfirmDialog` (standard variant + typed-confirmation variant for Graduated Purge)
  - `DataTable` + `Pagination` bound to `{ page, limit, total, totalPages }`
  - `EmptyState`, `ErrorBanner`, `Skeleton` loaders, `ToastProvider`
- [x] **`components/layout/PortalShell.tsx`:**
  - Responsive collapsible sidebar (desktop) + slide-over drawer (mobile).
  - Sticky top bar displaying active portal label, user name/role badge, **Notification Bell** popover, and Sign Out button.
- [x] **`components/notifications/NotificationBell.tsx` & `NotificationInbox.tsx`:**
  - Fetches `GET /api/notifications/my?unread=true&limit=5` for unread count + dropdown list.
  - Supports mark single read (`POST /api/notifications/:id/read`) and mark all read (`POST /api/notifications/read-all`).
  - Reusable `NotificationInbox` component mounted at `/student/notifications`, `/employee/notifications`, and `/admin/notifications`.

### Phase 4: Authentication & Root Entry (`app/`)

- [x] **Root Redirect (`app/page.tsx`):**
  - Server Component reading `auth.api.getSession({ headers: await headers() })`.
  - Redirects: unauthenticated → `/sign-in`; `mustChangePassword` → `/change-password`; `ADMIN` → `/admin`; `EMPLOYEE` → `/employee`; `STUDENT` → `/student`.
- [x] **Auth Layout (`app/(auth)/layout.tsx`):**
  - Centered institutional card layout with Bangla Department Library branding.
  - Redirects already signed-in users (except when `mustChangePassword === true` on `/change-password`).
- [x] **Sign In (`app/(auth)/sign-in/page.tsx`):**
  - Email + password form, `signIn.email`, handles banned/suspended & unverified errors, honors `?redirect=` if safe relative path.
  - No public signup CTA; includes admin-issued account notice.
- [x] **Forgot Password (`app/(auth)/forgot-password/page.tsx`) & Reset Password (`app/(auth)/reset-password/page.tsx`):**
  - Token extraction from `searchParams`, form validation, success/expired token states.
- [x] **Verify Email (`app/(auth)/verify-email/page.tsx`):**
  - Token verification state + link to `/sign-in`.
- [x] **Mandatory Password Change (`app/(auth)/change-password/page.tsx`):**
  - Forces password update when `mustChangePassword === true`; calls password-change + `mustChangePassword=false` completion endpoint, then redirects to role home.
- [x] **Unauthorized (`app/unauthorized/page.tsx`):**
  - Clear 403 view with button back to user's permitted portal root.

---

## 4. Build Portals in Dependency Order

### Module 1 — Student Portal (`/student/*`)

Create `app/(portals)/student/layout.tsx` calling server-side `requireRole("STUDENT")` (redirecting on failure) wrapped in `PortalShell`.

- [x] **`/student` (Overview):**
  - Parallel fetch of `GET /api/loans/my`, `GET /api/requests/my`, `GET /api/fines/my`, `GET /api/notifications/my?unread=true&limit=5`.
  - Render Borrow Eligibility banner, 4 KPI summary cards, due-soon/overdue loan alerts, and recent unread notifications.
- [x] **`/student/catalog` (Year-Filtered Catalog):**
  - URL-synced filters (`search`, `category`, `availability`, `page`, `limit`) calling `GET /api/books`.
  - Display "Academic Year {N}" context pill, cover thumbnails with typographic fallback, availability count, and pagination.
- [x] **`/student/catalog/[id]` (Book Detail & Borrow Request):**
  - Fetch `GET /api/books/:id` and `GET /api/requests/my` (to detect existing `PENDING` request for this book).
  - Handle `403 FORBIDDEN` cleanly if book is outside student's `allowedYears`.
  - Borrow Request modal submitting `POST /api/requests` (`{ bookId, note? }`) and surfacing backend `POLICY_VIOLATION` / `CONFLICT` messages inline.
- [x] **`/student/requests` (My Requests):**
  - Fetch `GET /api/requests/my`, client-side status tabs (`PENDING`, `APPROVED`, `FULFILLED`, `REJECTED`, `CANCELLED`, `EXPIRED`), show `dueDate` on approved and `rejectionReason` on rejected.
  - Cancel action on `PENDING` requests via `POST /api/requests/:id/cancel` + confirm dialog.
- [x] **`/student/loans` (My Loans):**
  - Fetch `GET /api/loans/my`; split into Current (`ACTIVE`, `OVERDUE`) and History (`RETURNED`, `LOST`), showing copy `accessionNo`, `dueDate`, overdue days, `extensions`, and linked `fine`.
- [x] **`/student/fines` (My Fines):**
  - Fetch `GET /api/fines/my`; prominent `totalUnpaid` banner with desk payment instructions + itemized fine table.
- [x] **`/student/notifications`:** Mount `NotificationInbox`.

### Module 2 — Employee Desk (`/employee/*`)

Create `app/(portals)/employee/layout.tsx` allowing `EMPLOYEE` and `ADMIN` wrapped in `PortalShell`.

- [x] **`/employee` (Desk Overview):**
  - Fetch `GET /api/admin/dashboard/employee` (`pendingRequests`, `overdueLoans`, `todayReturns`).
  - Render 3 metric cards + actionable Overdue Loans table with quick Return / Mark Lost triggers.
- [x] **`/employee/requests` (Request Queue):**
  - URL-synced filters (`status`, `year`, `session`, `page`) calling `GET /api/requests`.
  - **Approve Modal:** Fetch `GET /api/settings` (enforce `dueDate <= now + maxLoanDays`) + `GET /api/books/:bookId` (optional `AVAILABLE` `copyId` picker). Submit `POST /api/requests/:id/approve`; handle `409 CONFLICT` race conditions gracefully.
  - **Reject Modal:** Required `reason` (1–300 chars) → `POST /api/requests/:id/reject`.
  - *(Optional if separate handover step is used)* Fulfill action → `POST /api/requests/:id/fulfill`.
- [x] **`/employee/loans` (Loans Desk):**
  - URL-synced filters (`status`, `studentId`, `overdue`, `page`) calling `GET /api/loans`.
  - **Return Modal:** Condition radio/select (`good`, `fair`, `poor`, `lost`), informational fine preview based on `LibrarySettings`, submit `POST /api/loans/:id/return`.
  - **Extend Modal:** `days` input capped at `settings.extensionDays`; disabled when `loan.extensions >= settings.maxExtensions` → `POST /api/loans/:id/extend`.
  - **Mark Lost Modal:** Optional `replacementCost` → `POST /api/loans/:id/mark-lost`.
- [x] **`/employee/fines` (Fines Desk):**
  - URL-synced filters (`status`, `studentId`, `page`) calling `GET /api/fines`.
  - **Record Payment Dialog:** Confirm manual desk settlement → `POST /api/fines/:id/pay`.
- [x] **`/employee/catalog`:** Read-only full catalog (`GET /api/books`, `GET /api/books/:id`) with copy-level status visibility.
- [x] **`/employee/notifications`:** Mount `NotificationInbox`.

### Module 3 — Admin Core Operations (`/admin/*`)

Create `app/(portals)/admin/layout.tsx` calling `requireRole("ADMIN")` wrapped in `PortalShell`.

- [x] **Shared Desk Pages in Admin Shell:**
  - `/admin/requests` — Reuse request queue components.
  - `/admin/loans` — Reuse loans table with **Admin-only Force Return** (`POST /api/loans/:id/force-return`) enabled.
  - `/admin/fines` — Reuse fines table with **Admin-only Waive Fine** modal (`waivedReason` 1–300 chars → `POST /api/fines/:id/waive`) enabled.
- [x] **Books & Copies (`/admin/books`, `/admin/books/new`, `/admin/books/[id]`):**
  - `/admin/books`: Paginated catalog table + Delete book (`DELETE /api/books/:id`) with `409 CONFLICT` feedback if active loans exist.
  - `/admin/books/new`: Book metadata form (`createBookSchema`), `allowedYears` multi-select (`1–4`), **Cloudinary Cover Uploader** (`POST /api/upload/cover`, client-side 2MB + `image/*` check, preview), and dynamic initial copies list → `POST /api/books`.
  - `/admin/books/[id]`: Edit metadata/cover/`allowedYears` (`PATCH /api/books/:id`) + Copies section to add copy (`POST /api/books/:id/copies`) and delete copy (`DELETE /api/books/:id/copies/:copyId`, disabled for `ISSUED`/`RESERVED`).
- [x] **Student Management (`/admin/students`, `/admin/students/[id]`):**
  - `/admin/students`: Filters (`search`, `session`, `academicYear`, `status`, `page`) calling `GET /api/admin/students` + Create Student modal (`POST /api/admin/students` with temp-password email notice & duplicate `(session, roll)` 409 handling).
  - `/admin/students/[id]`: Fetch `GET /api/admin/students/:id`. Implement:
    - Profile edit form (`PATCH /api/admin/students/:id`)
    - Borrow access switch (`POST /api/admin/students/:id/borrow-access`)
    - Suspend / Reactivate buttons (`POST /api/admin/users/:userId/suspend`, `reactivate`)
    - Trigger password reset (`POST /api/admin/users/:userId/reset-password`)
    - Single-student promote (`POST /api/admin/students/:id/promote`)
    - Hard delete user (`DELETE /api/admin/users/:userId`) with high-severity confirmation
    - Student loans & fines tabs.
- [x] **Employee Management (`/admin/employees`):**
  - Create Employee modal (`POST /api/admin/employees` with temp-password email notice).
  - Employee table (backed by `GET /api/admin/employees`) with Suspend / Reactivate / Reset Password / Delete actions.
- [x] **Library Settings (`/admin/settings`):**
  - Fetch `GET /api/settings`, bind numeric policy form validated with `librarySettingsSchema` bounds, submit `PATCH /api/settings`.

### Module 4 — Admin Lifecycle, Governance & Analytics

- [x] **Academic Promotions (`/admin/promotions`):**
  - Configure `session`, `mode` (`FULL` | `SINGLE_YEAR`), `fromYear` → run `POST /api/admin/promotions/preview`.
  - Render transition counts (`1→2`, `2→3`, `3→4`, `4→GRADUATED`) and Blocked Students table.
  - Configure `graduateFourth` & `overrideOverdue` → execute `POST /api/admin/promotions/execute` with confirmation.
  - Display Promotion Batch History (`GET /api/admin/promotions`) with modal JSON `snapshot` viewer.
- [x] **Graduated Purge (`/admin/graduated`):**
  - Require `session` filter → fetch `GET /api/admin/graduated?session=...` showing eligible vs blocked graduates.
  - Enforce 3-step purge flow:
    1. Run Dry Run (`POST /api/admin/graduated/purge` with `dryRun: true`).
    2. Offer client-side JSON/CSV snapshot download from dry-run response.
    3. Unlock Purge button only when typed input matches `"PURGE <session>"` → submit `dryRun: false`.
- [x] **Announcements (`/admin/announcements`):**
  - Composer form (`title`, `body`, optional `roleTarget`, optional `yearTarget`, optional `expiresAt`) → `POST /api/admin/announcements`.
  - Sent announcements table (`GET /api/admin/announcements`).
- [x] **Audit Logs (`/admin/audit`):**
  - Filterable table (`actorId`, `action`, `entityType`, `from`, `to`, `page`) calling `GET /api/admin/audit` + expandable JSON `metadata` drawer.
- [x] **Admin Analytics Dashboard (`/admin`):**
  - Fetch summary (`summary`), borrow charts (`year-wise` with `from`/`to`, `category-wise`), `top-books`, `fines` breakdown (`from`/`to`), and `overdue-list` (top 20).
  - Ensure empty states render cleanly when zero loans/fines exist.
- [x] **`/admin/notifications`:** Mount `NotificationInbox`.

---

## 5. Cross-Cutting Implementation Rules

- [x] **Never duplicate validation bounds:** Import or mirror Zod constraints from `lib/validations/*.schema.ts` for client-side feedback, while always respecting server validation errors (`400 VALIDATION_ERROR`).
- [x] **Never calculate authoritative fines on the client:** Any fine preview during return is clearly labeled as an estimate; the server-returned `Fine` record is the source of truth.
- [x] **Always send ISO-8601 strings with offset** (`date.toISOString()`) for `dueDate`, `expiresAt`, `from`, and `to` query/body params validated by `isoDateSchema`.
- [x] **Always guard destructive and policy-sensitive actions:** Confirmation dialogs for delete, suspend, reject, cancel, mark-lost, force-return, waive, promote, and typed confirmation + dry run for purge.
- [x] **Keep Bangla text readable:** Test long Bangla book titles and author names in cards, tables, and narrow mobile viewports (`line-clamp`, `break-words`, proper line-height).
- [ ] **Keep motion accessible and purposeful:** Respect reduced-motion preferences, avoid continuous decorative loops, and never animate focus or state changes in a way that obscures interaction feedback.
- [x] **Refresh server state after mutations:** Revalidate/refetch tables and summary cards after every `POST`, `PATCH`, or `DELETE`.
- [ ] **Use TanStack Query for server state:** Mutations must invalidate or update the relevant queries and active KPI/table summaries. Do not introduce a second server-data cache in Zustand.
- [ ] **Use Zustand only for shared client state:** Transient UI state may be stored in Zustand when multiple component boundaries need it. Keep API responses, sessions, table filters, pagination, and URL state with TanStack Query, Better-Auth, or Next.js respectively.

---

## 6. Required Verification & Testing

### Role & Auth Routing
- [x] Unauthenticated visit to `/student`, `/employee`, `/admin` redirects to `/sign-in?redirect=...`.
- [x] Wrong-role visit redirects to `/unauthorized`.
- [x] User with `mustChangePassword=true` is redirected to `/change-password` and cannot access portal routes until completed.
- [x] Sign-in displays clear messages for `SUSPENDED`/banned accounts and invalid credentials.

### Student Flow
- [x] Student catalog only shows books allowed for the student's `academicYear`; direct navigation to a restricted book ID displays a clean `403` state.
- [x] Borrow request surfaces policy violations (`422`) and duplicate/no-copy conflicts (`409`) cleanly; cancel works on `PENDING` requests.
- [x] Student loans and fines accurately reflect approvals, returns, and fine status changes.

### Employee & Admin Desk Flow
- [x] Approving a request enforces `maxLoanDays`, handles `409` concurrent approval conflicts, and updates request/loan/copy lists.
- [x] Rejecting a request requires 1–300 char reason.
- [x] Returning a loan updates copy status, displays any newly generated fine, and respects server calculations.
- [x] Extension button is disabled once `extensions >= maxExtensions`.
- [x] Employee cannot see/trigger Admin-only actions (`Force Return`, `Waive Fine`, Book CRUD, User management, Settings, Promotions, Purge, Audit).

### Admin Lifecycle & Build Gates
- [x] Book cover upload rejects files > 2MB or non-images before hitting Cloudinary and renders uploaded `secure_url` via `next/image`.
- [x] Promotion preview identifies blocked students; execute updates existing profiles and records batch history.
- [x] Graduated purge requires dry run + exact `"PURGE <session>"` confirmation and allows archive download.
- [x] Mobile (`375px`) and desktop (`1280px+`) layouts have no horizontal overflow or clipped modals.
- [x] `npm run lint`, `npm run test`, and `npm run build` pass with zero TypeScript or ESLint errors.
- [ ] Motion verification:
  - Shared UI transitions run without layout shift or blocked interaction.
  - Reduced-motion users receive minimal or no animation.
  - Modals, drawers, popovers, forms, tables, and notifications remain keyboard-accessible while animated.
  - No server-state mutation or navigation behavior depends on animation completion.
