# Backend Execution & Implementation Guide
**Project:** Bangla Department Library, Rajshahi College  
**Prerequisite Status:** Module L complete; backend modules complete  
**Target Architecture:** Next.js App Router (Server Actions + Route Handlers), Better-Auth, Zod, Prisma, PostgreSQL/Neon

**Frontend Presentation Note:** Motion/UI animation is a frontend concern only. It must not add backend dependencies, alter Route Handlers or Server Actions, or change API response shapes.

---

## 1. Golden Rule of Build Order
Never start with borrow requests or dashboard analytics. Build the backend from the inside out so every endpoint reuses the same authentication, validation, response, transaction, audit, notification, and policy helpers:

1. **Layer 1:** Environment, Prisma schema, database migration, and seed prerequisites
2. **Layer 2:** Core utilities (`src/lib/*` — auth guard, Zod validation, API errors, audit, notifications, email, Cloudinary)
3. **Layer 3:** Domain services (`src/services/*` — books, users, requests, loans, fines, promotion, purge, analytics)
4. **Layer 4:** Route Handlers and Server Actions in dependency order
5. **Layer 5:** Integration verification (Postman/Thunder Client/REST Client), cron, and hardening

The PRD is the source of truth for exact permissions, endpoints, statuses, business rules, and environment variables.

---

## 2. Environment & Configuration

Configure and validate these variables before implementing domain modules:

```env
DATABASE_URL=postgresql://...neon... (pooled)
DIRECT_URL=postgresql://...neon... (direct, for migrations)

BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=https://library.example.com

GMAIL_USER=...
GMAIL_APP_PASSWORD=...

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

CRON_SECRET=...
NEXT_PUBLIC_APP_URL=https://library.example.com
```

- [x] Use `DIRECT_URL` for migrations and `DATABASE_URL` for application queries.
- [x] Add server-only environment validation; fail fast on missing or invalid values.
- [x] Never commit `.env` or secrets.

---

## 3. Step-by-Step Execution Checklist

### Phase 1: Prisma Schema & Database Foundation

- [x] Create or update `prisma/schema.prisma`.
- [x] Add Better-Auth `User` fields, including `role`, `status`, `banned`, and `mustChangePassword`.
- [x] Add `StudentProfile` with unique `(session, roll)`, academic year, `borrowAccess`, and loan limit.
- [x] Add `EmployeeProfile`.
- [x] Add `Book` and `BookCopy`; keep `Book.totalCopies` synchronized.
- [x] Add `BorrowRequest`, `Loan`, `Fine`, `PromotionBatch`, `LibrarySettings`, `Notification`, `Announcement`, and `AuditLog`.
- [x] Add explicit states:
  - Student: `ACTIVE`, `SUSPENDED`, `GRADUATED`
  - Request: `PENDING`, `APPROVED`, `FULFILLED`, `REJECTED`, `CANCELLED`, `EXPIRED`
  - Loan: `ACTIVE`, `RETURNED`, `OVERDUE`, `LOST`
  - Fine: `UNPAID`, `PAID`, `WAIVED`
- [x] Add indexes for request/loan/fine status, due date, student session/year/status, and audit timestamp/action.
- [x] Generate and apply the migration using Neon `DIRECT_URL`.
- [x] Create a settings singleton with `id=1`; upsert on first access.

### Phase 2: Core Infrastructure (`src/lib/`)

Create these files/modules before touching feature endpoints:

- [x] **Environment module** — Validate server-only configuration.
- [x] **Auth guard** — `requireRole(...roles)`, session lookup, role enforcement, and ownership checks.
- [x] **API error helpers** — Standard typed error shape:
  - `{ error: string, code: "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "VALIDATION_ERROR" | "POLICY_VIOLATION" }`
- [x] **Zod utilities** — Reusable schemas for cuid IDs, pagination, dates, and common payload fields.
- [x] **Audit helper** — `logAudit(actorId, action, entityType, entityId, metadata?)`; audit writes must be immutable.
- [x] **Notification helper** — `notify(userId, type, title, message, { email? })`; in-app notification is always required.
- [x] **Email helper** — Nodemailer/Gmail singleton and templates for credentials, reset, decisions, reminders, fines, suspension, promotion, and announcements.
- [x] **Cloudinary helper** — Secure upload configuration and folder handling.
- [x] **Prisma helpers** — Pagination, settings retrieval, active-loan checks, unpaid-fine checks, and transaction-safe writes.

Every mutation must authenticate, enforce role/ownership, validate Zod input, enforce policy, and return a typed error.

### Phase 3: Better-Auth Configuration

- [x] Enable email/password authentication.
- [x] Enable email verification and password reset through Nodemailer/Gmail.
- [x] Configure `role` as server-managed and not settable from client signup.
- [x] Configure a 5-minute cookie cache and secure, httpOnly, sameSite=lax session cookie.
- [x] Disable public signup.
- [x] Implement admin-only account creation with temporary passwords.
- [x] Force password change with `mustChangePassword`.
- [x] Protect route groups: `/admin/*`, `/employee/*`, `/student/*`.
- [x] Verify all Server Actions and Route Handlers call `requireRole` at entry.

### Phase 4: Shared Validation Schemas (`src/lib/validations/`)

- [x] `book.schema.ts` — Create/update book, copy, cover upload, and book filters.
- [x] `user.schema.ts` — Student/employee creation and profile edits.
- [x] `request.schema.ts` — Request creation, approval, rejection, and cancellation.
- [x] `loan.schema.ts` — Return, extension, force-return, and lost-loan payloads.
- [x] `fine.schema.ts` — Payment and waiver payloads.
- [x] `promotion.schema.ts` — Preview and execute payloads.
- [x] `purge.schema.ts` — Dry run and typed confirmation.
- [x] `settings.schema.ts` — Validated library settings.
- [x] `notification.schema.ts` — Notification filters/read operations.
- [x] `dashboard.schema.ts` — Date-range and analytics filters.

Validation must occur before touching Prisma.

---

## 4. Build Domain Modules in Dependency Order

### Module A — Library Settings

- [x] `GET /api/settings`
- [x] `PATCH /api/settings`
- [x] Validate positive/safe bounds, for example:
  - `maxLoanDays`: 1–60
  - `finePerDay`: 0–1000
- [x] Audit `SETTINGS_UPDATE`.
- [x] Enforce ADMIN-only update and ADMIN/EMPLOYEE read.

### Module B — Books & Copies

- [x] `GET /api/books`
- [x] `GET /api/books/:id`
- [x] `POST /api/books`
- [x] `PATCH /api/books/:id`
- [x] `DELETE /api/books/:id`
- [x] `POST /api/books/:id/copies`
- [x] `DELETE /api/books/:id/copies/:copyId`
- [x] `POST /api/upload/cover`
- [x] Validate title, author, ISBN, `allowedYears`, and cover URL.
- [x] Students receive only books where `allowedYears` includes their academic year.
- [x] Recompute `Book.totalCopies` in the same transaction as copy create/delete.
- [x] Block book deletion when active/overdue loans exist.
- [x] Block copy deletion when status is `ISSUED` or `RESERVED`.
- [x] Restrict cover uploads to `image/*`, maximum 2MB.
- [x] Store Cloudinary `secure_url`.
- [x] Audit book/copy mutations.

### Module C — Student & Employee Management

- [x] `POST /api/admin/students`
- [x] `POST /api/admin/employees`
- [x] `GET /api/admin/students`
- [x] `GET /api/admin/students/:id`
- [x] `PATCH /api/admin/students/:id`
- [x] `POST /api/admin/users/:id/suspend`
- [x] `POST /api/admin/users/:id/reactivate`
- [x] `POST /api/admin/users/:id/reset-password`
- [x] `POST /api/admin/students/:id/borrow-access`
- [x] `DELETE /api/admin/users/:id`
- [x] Enforce unique `(session, roll)`.
- [x] Create the user/profile and send temporary credentials in the server flow.
- [x] Set `banned=true` on suspension and `banned=false` on reactivation.
- [x] Send suspension/reactivation email notifications.
- [x] Audit all sensitive mutations.

### Module D — Borrow Requests

Implement the student request check order exactly:

1. Student `ACTIVE` and `borrowAccess=true`.
2. Book exists.
3. Book `allowedYears` includes the student's academic year.
4. Active loan count is below the limit.
5. Unpaid fine sum does not exceed `settings.maxFineBeforeBlock`.
6. An available copy exists.
7. No duplicate pending request exists for the same student/book.

Endpoints:

- [x] `POST /api/requests`
- [x] `GET /api/requests/my`
- [x] `POST /api/requests/:id/cancel`
- [x] `GET /api/requests`
- [x] `POST /api/requests/:id/approve`
- [x] `POST /api/requests/:id/reject`
- [x] `POST /api/requests/:id/fulfill`

Approval must:

- [x] Validate `dueDate <= now + settings.maxLoanDays`.
- [x] Select/assign an available copy using a concurrency guard.
- [x] Prevent double approval when status is no longer `PENDING`.
- [x] Create a loan, approve the request, and issue the copy in one transaction.
- [x] Notify/email the student.
- [x] Audit `REQUEST_APPROVE`.

Rejection must require a 1–300 character reason, update the request, notify/email the student, and audit `REQUEST_REJECT`.

### Module E — Loans

- [x] `GET /api/loans`
- [x] `GET /api/loans/my`
- [x] `POST /api/loans/:id/return`
- [x] `POST /api/loans/:id/extend`
- [x] `POST /api/loans/:id/force-return`
- [x] `POST /api/loans/:id/mark-lost`

Return must:

- [x] Accept only `good`, `fair`, `poor`, or `lost`.
- [x] Calculate overdue days server-side.
- [x] Apply the configured grace period.
- [x] Create a fine if the amount is greater than zero.
- [x] Update loan/copy status and notify the student.
- [x] Run atomically and write an audit record.

Fine formula:

```text
daysOverdue =
  max(0, ceil((returnedAt - dueDate) / day) - gracePeriodDays)

fineAmount = daysOverdue * finePerDay
```

- [x] Reject extension beyond `maxExtensions` or `extensionDays`.
- [x] Restrict force-return to ADMIN.
- [x] Restrict lost handling to ADMIN/EMPLOYEE.
- [x] Never accept a fine amount from the client.

### Module F — Fines

- [x] `GET /api/fines`
- [x] `GET /api/fines/my`
- [x] `POST /api/fines/:id/pay`
- [x] `POST /api/fines/:id/waive`
- [x] Record `paidAt` and `recordedById` on payment.
- [x] Require a waiver reason.
- [x] Restrict waiver to ADMIN.
- [x] Audit `FINE_PAY` and `FINE_WAIVE`.

### Module G — Promotion

- [x] `POST /api/admin/promotions/preview`
- [x] `POST /api/admin/promotions/execute`
- [x] `GET /api/admin/promotions`
- [x] `POST /api/admin/students/:id/promote`
- [x] Preview counts and blocked students for active/overdue loans or unpaid fines.
- [x] Promote years 1→2, 2→3, and 3→4 on the existing profile.
- [x] Move fourth-year students to `GRADUATED`, `graduatedAt=now`, `borrowAccess=false`.
- [x] Support `overrideOverdue` only when explicitly requested.
- [x] Create `PromotionBatch` with snapshot JSON.
- [x] Email promoted students.
- [x] Audit `PROMOTE_BATCH` and `PROMOTE_SINGLE`.
- [x] Never create a new account during promotion.

### Module H — Graduated Purge

- [x] `GET /api/admin/graduated`
- [x] `POST /api/admin/graduated/purge`
- [x] Require exact confirmation text: `"PURGE <session>"`.
- [x] Require a dry run before deletion.
- [x] Block any graduate with active/overdue loans or unpaid fines.
- [x] Export or snapshot graduate/loan history before deletion.
- [x] Store the purge snapshot in audit metadata or Cloudinary archives.
- [x] Delete through an audited, controlled transaction.
- [x] Audit `PURGE_GRADUATES`.

### Module I — Notifications & Announcements

- [x] `GET /api/notifications/my`
- [x] `POST /api/notifications/:id/read`
- [x] `POST /api/notifications/read-all`
- [x] `POST /api/admin/announcements`
- [x] `GET /api/admin/announcements`
- [x] Persist an in-app row for every notification.
- [x] Send email for high-priority events.
- [x] Support announcement targeting by role/year where configured.
- [x] Audit `ANNOUNCEMENT_CREATE`.

Supported types:

- `REQUEST_APPROVED`
- `REQUEST_REJECTED`
- `BOOK_DUE_SOON`
- `BOOK_OVERDUE`
- `FINE_ISSUED`
- `ACCOUNT_SUSPENDED`
- `ACCOUNT_PROMOTED`
- `ANNOUNCEMENT`

### Module J — Audit Logs

- [x] `GET /api/admin/audit`
- [x] Support actor, action, entity type, date range, and pagination filters.
- [x] Write the minimum PRD action set.
- [x] Never expose update/delete endpoints.
- [x] Treat audit logs as the source of truth for sensitive operations.

### Module K — Dashboard Analytics

- [x] `GET /api/admin/dashboard/summary`
- [x] `GET /api/admin/dashboard/year-wise`
- [x] `GET /api/admin/dashboard/category-wise`
- [x] `GET /api/admin/dashboard/top-books`
- [x] `GET /api/admin/dashboard/fines`
- [x] `GET /api/admin/dashboard/overdue-list`
- [x] `GET /api/admin/dashboard/employee`
- [x] Implement employee-limited pending requests, overdue list, and today's returns.
- [x] Keep analytics read-only and bounded by validated filters.

### Module L — Cron Jobs

- [x] `GET /api/cron/reminders`
- [x] `GET /api/cron/expire-requests`
- [x] `GET /api/cron/overdue-fines` only if required for reminders/fine consistency
- [x] Require `CRON_SECRET`.
- [x] Daily at 8:00 AM: due-in-3-days, due-today, and overdue reminders.
- [x] Daily: expire pending requests older than 7 days.
- [x] Set overdue loan status and send notifications/emails.
- [x] Log failures without corrupting request/loan state.

---

## 5. API Route Map

Use the PRD route map as the endpoint contract:

- **Auth:** `/api/auth/*`
- **Books:** `/api/books`, `/api/books/:id`, `/api/books/:id/copies`, `/api/upload/cover`
- **Users:** `/api/admin/students`, `/api/admin/employees`, `/api/admin/users/:id`
- **Requests:** `/api/requests`, `/api/requests/my`
- **Loans:** `/api/loans`, `/api/loans/my`
- **Fines:** `/api/fines`, `/api/fines/my`
- **Promotions:** `/api/admin/promotions`
- **Graduated:** `/api/admin/graduated`
- **Settings:** `/api/settings`
- **Notifications:** `/api/notifications`
- **Announcements:** `/api/admin/announcements`
- **Audit:** `/api/admin/audit`
- **Dashboard:** `/api/admin/dashboard`
- **Cron:** `/api/cron`

---

## 6. Cross-Cutting Implementation Rules

- [x] Every route/action validates input with Zod before Prisma.
- [x] Every mutation calls `requireRole`.
- [x] Student-owned resources require ownership checks.
- [x] Use `prisma.$transaction` for approval, return, promotion, purge, and settings-sensitive multi-record writes.
- [x] Use guarded updates or `FOR UPDATE SKIP LOCKED` semantics for copy assignment.
- [x] Prevent duplicate approval with `status=PENDING` guard.
- [x] Emails are fire-and-forget and never block/roll back committed transactions.
- [x] Fine calculations are server-side only.
- [x] SQL injection is prevented through Prisma.
- [x] Secrets remain in environment variables.
- [x] Structured logs include actor, action, entity, and result.
- [x] Optional Sentry integration must not replace audit logs.

---

## 7. Required Tests

### Authorization

- [x] Anonymous users are denied.
- [x] Wrong-role users are denied.
- [x] Students cannot access another student's resources.
- [x] Client cannot set `role`.

### Catalog & Borrowing

- [x] Catalog is filtered by academic year.
- [x] Year restriction is enforced on request creation.
- [x] Duplicate pending requests are rejected.
- [x] Loan limit and unpaid fine policies are enforced.
- [x] Concurrent approval cannot assign the same copy.

### Loans & Fines

- [x] Fine calculation handles exact and partial overdue boundaries.
- [x] Grace period is applied.
- [x] Return atomically updates loan, copy, and fine state.
- [x] Payment and waiver permissions are enforced.
- [x] Extension limits are enforced.

### Promotion & Purge

- [x] Preview identifies blocked students.
- [x] Batch promotion preserves account identity.
- [x] Fourth-year students graduate and lose borrowing access.
- [x] Purge requires dry run and exact typed confirmation.
- [x] Purge blocks active loans and unpaid fines.

### Operations

- [x] Cron secret is required.
- [x] Expiry age boundary is correct.
- [x] Email failure does not roll back a successful mutation.
- [x] Sensitive mutations write audit records.

---

## 8. Completion Gates

Do not mark a module complete until:

- [x] Migration applies cleanly.
- [x] Zod validation covers every input.
- [x] Authorization runs at entry.
- [x] Ownership checks cover student resources.
- [x] Transactions cover multi-record writes.
- [x] Concurrency-sensitive operations are guarded.
- [x] Audit records exist for sensitive mutations.
- [x] Notifications are created.
- [x] Email failures are logged and non-blocking.
- [x] Tests pass.
- [x] Errors use the typed error shape.
- [x] No secrets or `.env` files are committed.

---

## 9. Recommended Delivery Order

1. Schema and core infrastructure
2. Authentication and authorization
3. Settings and users
4. Books and copies
5. Borrow requests
6. Loans and fines
7. Promotion and purge
8. Notifications and announcements
9. Audit and analytics
10. Cron jobs
11. End-to-end verification and hardening
