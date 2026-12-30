# Backend Execution & Implementation Guide
**Project:** Bangla Department Library, Rajshahi College  
**Prerequisite Status:** Phase 2 complete; Better-Auth configuration pending  
**Target Architecture:** Next.js App Router (Server Actions + Route Handlers), Better-Auth, Zod, Prisma, PostgreSQL/Neon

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

- [ ] Use `DIRECT_URL` for migrations and `DATABASE_URL` for application queries.
- [ ] Add server-only environment validation; fail fast on missing or invalid values.
- [ ] Never commit `.env` or secrets.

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

- [ ] Enable email/password authentication.
- [ ] Enable email verification and password reset through Nodemailer/Gmail.
- [ ] Configure `role` as server-managed and not settable from client signup.
- [ ] Configure a 5-minute cookie cache and secure, httpOnly, sameSite=lax session cookie.
- [ ] Disable public signup.
- [ ] Implement admin-only account creation with temporary passwords.
- [ ] Force password change with `mustChangePassword`.
- [ ] Protect route groups: `/admin/*`, `/employee/*`, `/student/*`.
- [ ] Verify all Server Actions and Route Handlers call `requireRole` at entry.

### Phase 4: Shared Validation Schemas (`src/lib/validations/`)

- [ ] `book.schema.ts` — Create/update book, copy, cover upload, and book filters.
- [ ] `user.schema.ts` — Student/employee creation and profile edits.
- [ ] `request.schema.ts` — Request creation, approval, rejection, and cancellation.
- [ ] `loan.schema.ts` — Return, extension, force-return, and lost-loan payloads.
- [ ] `fine.schema.ts` — Payment and waiver payloads.
- [ ] `promotion.schema.ts` — Preview and execute payloads.
- [ ] `purge.schema.ts` — Dry run and typed confirmation.
- [ ] `settings.schema.ts` — Validated library settings.
- [ ] `notification.schema.ts` — Notification filters/read operations.
- [ ] `dashboard.schema.ts` — Date-range and analytics filters.

Validation must occur before touching Prisma.

---

## 4. Build Domain Modules in Dependency Order

### Module A — Library Settings

- [ ] `GET /api/settings`
- [ ] `PATCH /api/settings`
- [ ] Validate positive/safe bounds, for example:
  - `maxLoanDays`: 1–60
  - `finePerDay`: 0–1000
- [ ] Audit `SETTINGS_UPDATE`.
- [ ] Enforce ADMIN-only update and ADMIN/EMPLOYEE read.

### Module B — Books & Copies

- [ ] `GET /api/books`
- [ ] `GET /api/books/:id`
- [ ] `POST /api/books`
- [ ] `PATCH /api/books/:id`
- [ ] `DELETE /api/books/:id`
- [ ] `POST /api/books/:id/copies`
- [ ] `DELETE /api/books/:id/copies/:copyId`
- [ ] `POST /api/upload/cover`
- [ ] Validate title, author, ISBN, `allowedYears`, and cover URL.
- [ ] Students receive only books where `allowedYears` includes their academic year.
- [ ] Recompute `Book.totalCopies` in the same transaction as copy create/delete.
- [ ] Block book deletion when active/overdue loans exist.
- [ ] Block copy deletion when status is `ISSUED` or `RESERVED`.
- [ ] Restrict cover uploads to `image/*`, maximum 2MB.
- [ ] Store Cloudinary `secure_url`.
- [ ] Audit book/copy mutations.

### Module C — Student & Employee Management

- [ ] `POST /api/admin/students`
- [ ] `POST /api/admin/employees`
- [ ] `GET /api/admin/students`
- [ ] `GET /api/admin/students/:id`
- [ ] `PATCH /api/admin/students/:id`
- [ ] `POST /api/admin/users/:id/suspend`
- [ ] `POST /api/admin/users/:id/reactivate`
- [ ] `POST /api/admin/users/:id/reset-password`
- [ ] `POST /api/admin/students/:id/borrow-access`
- [ ] `DELETE /api/admin/users/:id`
- [ ] Enforce unique `(session, roll)`.
- [ ] Create the user/profile and send temporary credentials in the server flow.
- [ ] Set `banned=true` on suspension and `banned=false` on reactivation.
- [ ] Send suspension/reactivation email notifications.
- [ ] Audit all sensitive mutations.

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

- [ ] `POST /api/requests`
- [ ] `GET /api/requests/my`
- [ ] `POST /api/requests/:id/cancel`
- [ ] `GET /api/requests`
- [ ] `POST /api/requests/:id/approve`
- [ ] `POST /api/requests/:id/reject`
- [ ] `POST /api/requests/:id/fulfill` (optional if approval and fulfillment are merged)

Approval must:

- [ ] Validate `dueDate <= now + settings.maxLoanDays`.
- [ ] Select/assign an available copy using a concurrency guard.
- [ ] Prevent double approval when status is no longer `PENDING`.
- [ ] Create a loan, approve the request, and issue the copy in one transaction.
- [ ] Notify/email the student.
- [ ] Audit `REQUEST_APPROVE`.

Rejection must require a 1–300 character reason, update the request, notify/email the student, and audit `REQUEST_REJECT`.

### Module E — Loans

- [ ] `GET /api/loans`
- [ ] `GET /api/loans/my`
- [ ] `POST /api/loans/:id/return`
- [ ] `POST /api/loans/:id/extend`
- [ ] `POST /api/loans/:id/force-return`
- [ ] `POST /api/loans/:id/mark-lost`

Return must:

- [ ] Accept only `good`, `fair`, `poor`, or `lost`.
- [ ] Calculate overdue days server-side.
- [ ] Apply the configured grace period.
- [ ] Create a fine if the amount is greater than zero.
- [ ] Update loan/copy status and notify the student.
- [ ] Run atomically and write an audit record.

Fine formula:

```text
daysOverdue =
  max(0, ceil((returnedAt - dueDate) / day) - gracePeriodDays)

fineAmount = daysOverdue * finePerDay
```

- [ ] Reject extension beyond `maxExtensions` or `extensionDays`.
- [ ] Restrict force-return to ADMIN.
- [ ] Restrict lost handling to ADMIN/EMPLOYEE.
- [ ] Never accept a fine amount from the client.

### Module F — Fines

- [ ] `GET /api/fines`
- [ ] `GET /api/fines/my`
- [ ] `POST /api/fines/:id/pay`
- [ ] `POST /api/fines/:id/waive`
- [ ] Record `paidAt` and `recordedById` on payment.
- [ ] Require a waiver reason.
- [ ] Restrict waiver to ADMIN.
- [ ] Audit `FINE_PAY` and `FINE_WAIVE`.

### Module G — Promotion

- [ ] `POST /api/admin/promotions/preview`
- [ ] `POST /api/admin/promotions/execute`
- [ ] `GET /api/admin/promotions`
- [ ] `POST /api/admin/students/:id/promote`
- [ ] Preview counts and blocked students for active/overdue loans or unpaid fines.
- [ ] Promote years 1→2, 2→3, and 3→4 on the existing profile.
- [ ] Move fourth-year students to `GRADUATED`, `graduatedAt=now`, `borrowAccess=false`.
- [ ] Support `overrideOverdue` only when explicitly requested.
- [ ] Create `PromotionBatch` with snapshot JSON.
- [ ] Email promoted students.
- [ ] Audit `PROMOTE_BATCH` and `PROMOTE_SINGLE`.
- [ ] Never create a new account during promotion.

### Module H — Graduated Purge

- [ ] `GET /api/admin/graduated`
- [ ] `POST /api/admin/graduated/purge`
- [ ] Require exact confirmation text: `"PURGE <session>"`.
- [ ] Require a dry run before deletion.
- [ ] Block any graduate with active/overdue loans or unpaid fines.
- [ ] Export or snapshot graduate/loan history before deletion.
- [ ] Store the purge snapshot in audit metadata or Cloudinary archives.
- [ ] Delete through an audited, controlled transaction.
- [ ] Audit `PURGE_GRADUATES`.

### Module I — Notifications & Announcements

- [ ] `GET /api/notifications/my`
- [ ] `POST /api/notifications/:id/read`
- [ ] `POST /api/notifications/read-all`
- [ ] `POST /api/admin/announcements`
- [ ] `GET /api/admin/announcements`
- [ ] Persist an in-app row for every notification.
- [ ] Send email for high-priority events.
- [ ] Support announcement targeting by role/year where configured.
- [ ] Audit `ANNOUNCEMENT_CREATE`.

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

- [ ] `GET /api/admin/audit`
- [ ] Support actor, action, entity type, date range, and pagination filters.
- [ ] Write the minimum PRD action set.
- [ ] Never expose update/delete endpoints.
- [ ] Treat audit logs as the source of truth for sensitive operations.

### Module K — Dashboard Analytics

- [ ] `GET /api/admin/dashboard/summary`
- [ ] `GET /api/admin/dashboard/year-wise`
- [ ] `GET /api/admin/dashboard/category-wise`
- [ ] `GET /api/admin/dashboard/top-books`
- [ ] `GET /api/admin/dashboard/fines`
- [ ] `GET /api/admin/dashboard/overdue-list`
- [ ] Implement employee-limited pending requests, overdue list, and today's returns.
- [ ] Keep analytics read-only and bounded by validated filters.

### Module L — Cron Jobs

- [ ] `GET /api/cron/reminders`
- [ ] `GET /api/cron/expire-requests`
- [ ] `GET /api/cron/overdue-fines` only if required for reminders/fine consistency
- [ ] Require `CRON_SECRET`.
- [ ] Daily at 8:00 AM: due-in-3-days, due-today, and overdue reminders.
- [ ] Daily: expire pending requests older than 7 days.
- [ ] Set overdue loan status and send notifications/emails.
- [ ] Log failures without corrupting request/loan state.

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

- [ ] Every route/action validates input with Zod before Prisma.
- [ ] Every mutation calls `requireRole`.
- [ ] Student-owned resources require ownership checks.
- [ ] Use `prisma.$transaction` for approval, return, promotion, purge, and settings-sensitive multi-record writes.
- [ ] Use guarded updates or `FOR UPDATE SKIP LOCKED` semantics for copy assignment.
- [ ] Prevent duplicate approval with `status=PENDING` guard.
- [ ] Emails are fire-and-forget and never block/roll back committed transactions.
- [ ] Fine calculations are server-side only.
- [ ] SQL injection is prevented through Prisma.
- [ ] Secrets remain in environment variables.
- [ ] Structured logs include actor, action, entity, and result.
- [ ] Optional Sentry integration must not replace audit logs.

---

## 7. Required Tests

### Authorization

- [ ] Anonymous users are denied.
- [ ] Wrong-role users are denied.
- [ ] Students cannot access another student's resources.
- [ ] Client cannot set `role`.

### Catalog & Borrowing

- [ ] Catalog is filtered by academic year.
- [ ] Year restriction is enforced on request creation.
- [ ] Duplicate pending requests are rejected.
- [ ] Loan limit and unpaid fine policies are enforced.
- [ ] Concurrent approval cannot assign the same copy.

### Loans & Fines

- [ ] Fine calculation handles exact and partial overdue boundaries.
- [ ] Grace period is applied.
- [ ] Return atomically updates loan, copy, and fine state.
- [ ] Payment and waiver permissions are enforced.
- [ ] Extension limits are enforced.

### Promotion & Purge

- [ ] Preview identifies blocked students.
- [ ] Batch promotion preserves account identity.
- [ ] Fourth-year students graduate and lose borrowing access.
- [ ] Purge requires dry run and exact typed confirmation.
- [ ] Purge blocks active loans and unpaid fines.

### Operations

- [ ] Cron secret is required.
- [ ] Expiry age boundary is correct.
- [ ] Email failure does not roll back a successful mutation.
- [ ] Sensitive mutations write audit records.

---

## 8. Completion Gates

Do not mark a module complete until:

- [ ] Migration applies cleanly.
- [ ] Zod validation covers every input.
- [ ] Authorization runs at entry.
- [ ] Ownership checks cover student resources.
- [ ] Transactions cover multi-record writes.
- [ ] Concurrency-sensitive operations are guarded.
- [ ] Audit records exist for sensitive mutations.
- [ ] Notifications are created.
- [ ] Email failures are logged and non-blocking.
- [ ] Tests pass.
- [ ] Errors use the typed error shape.
- [ ] No secrets or `.env` files are committed.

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
