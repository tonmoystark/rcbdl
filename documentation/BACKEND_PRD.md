# Backend PRD — Bangla Department Library, Rajshahi College

**Version:** 1.0  
**Stack:** Next.js (App Router, Server Actions + Route Handlers), Better-Auth, Zod, PostgreSQL (Neon), Prisma, Nodemailer (Gmail), Cloudinary  
**Scope:** Backend only (auth, business logic, data access, notifications, cron)

**Frontend Presentation Boundary:** Motion and UI animation belong to the frontend implementation only. They do not require backend endpoints, Prisma fields, API contract changes, or server-side state.

---

## 1. Goals

- Enforce strict role-based access: **ADMIN**, **EMPLOYEE**, **STUDENT**.
- Enforce **year-based book access** (1st–4th year students only see/borrow their year's books).
- Provide a **promotion system** (1→2, 2→3, 3→4, 4→graduate) without creating new accounts.
- Provide **graduated-student purge** (admin only, with safety checks + audit).
- Handle **borrow request → approval → loan → return → fine** lifecycle.
- Send **transactional emails** (credentials, approvals, reminders, fines) via Gmail.
- Upload **images** (book covers, avatars) to Cloudinary.
- Maintain **audit logs** for all sensitive operations.
- Expose **dashboard analytics** for admins.

---

## 2. Non-Goals (v1)

- No SMS notifications.
- No payment gateway (fines are recorded as paid manually by employee/admin).
- No multi-department support (Bangla only).
- No public catalog (login required).
- No mobile app.

---

## 3. Actors & Permissions

| Capability | ADMIN | EMPLOYEE | STUDENT |
|---|:---:|:---:|:---:|
| Create/edit/delete books | ✅ | ❌ | ❌ |
| Add/remove book copies | ✅ | ❌ | ❌ |
| Set book `allowedYears` | ✅ | ❌ | ❌ |
| View catalog (year-filtered) | ✅ | ✅ | ✅ |
| Create student accounts | ✅ | ❌ | ❌ |
| Create employee accounts | ✅ | ❌ | ❌ |
| Suspend/reactivate users | ✅ | ❌ | ❌ |
| Toggle student `borrowAccess` | ✅ | ✅ | ❌ |
| Promote students (batch/single) | ✅ | ❌ | ❌ |
| Purge graduated students | ✅ | ❌ | ❌ |
| View borrow requests | ✅ | ✅ | own only |
| Approve/reject requests | ✅ | ✅ | ❌ |
| Set due date on approval | ✅ | ✅ (within cap) | ❌ |
| Issue book (confirm handover) | ✅ | ✅ | ❌ |
| Record return | ✅ | ✅ | ❌ |
| Record fine payment | ✅ | ✅ | ❌ |
| Waive fine | ✅ | ❌ | ❌ |
| Extend loan due date | ✅ | ✅ (within policy) | ❌ |
| Create borrow request | ❌ | ❌ | ✅ |
| Cancel own pending request | ❌ | ❌ | ✅ |
| View own loans/fines | ❌ | ❌ | ✅ |
| View all audit logs | ✅ | ❌ | ❌ |
| Update library settings | ✅ | ❌ | ❌ |
| Send announcements | ✅ | ❌ | ❌ |
| View dashboard analytics | ✅ | limited | ❌ |

---

## 4. Auth (Better-Auth)

### 4.1 Configuration
- Email + password provider enabled.
- Email verification enabled (Nodemailer/Gmail).
- Password reset enabled (Nodemailer/Gmail).
- `role` field on `User` (`ADMIN | EMPLOYEE | STUDENT`), **not settable from client signup** (`input: false`).
- Cookie cache: 5 minutes.
- Session cookie: httpOnly, secure, sameSite=lax.

### 4.2 Signup Policy
- **Public signup disabled.** Only ADMIN can create accounts.
- Student/employee creation uses Better-Auth server API + temp password email.
- First login forces password change (flag `mustChangePassword` — add to `User` or `StudentProfile` if not present; if schema is frozen, enforce via UI + audit).

### 4.3 Guards
- `requireRole(...roles)` server helper: reads session, redirects/throws on mismatch.
- Middleware protects route groups: `/admin/*`, `/employee/*`, `/student/*`.
- All Server Actions and Route Handlers call `requireRole` at entry.

### 4.4 Auth API Surface (Better-Auth default + custom)
- `POST /api/auth/sign-in/email`
- `POST /api/auth/sign-out`
- `POST /api/auth/forget-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/verify-email`
- `GET  /api/auth/session`
- Custom admin-only:
  - `POST /api/admin/users/student` → create student
  - `POST /api/admin/users/employee` → create employee
  - `POST /api/admin/users/:id/suspend`
  - `POST /api/admin/users/:id/reactivate`
  - `POST /api/admin/users/:id/reset-password`

---

## 5. Domain Modules

### 5.1 Books (Admin)

**Endpoints / Actions**
- `GET /api/books?search=&year=&category=&availability=&page=&limit=`
  - Students: auto-filtered by `allowedYears` includes their `academicYear`.
  - Employees/Admins: no year filter unless requested.
- `GET /api/books/:id` → book + copies + availability count.
- `POST /api/books` (ADMIN) → create book + optional copies.
- `PATCH /api/books/:id` (ADMIN) → update metadata + `allowedYears`.
- `DELETE /api/books/:id` (ADMIN) → blocked if active/overdue loans exist.
- `POST /api/books/:id/copies` (ADMIN) → add copy (accessionNo unique).
- `DELETE /api/books/:id/copies/:copyId` (ADMIN) → blocked if copy is ISSUED/RESERVED.
- `POST /api/books/import` (ADMIN) → CSV/Excel bulk import (optional v1.1).
- `POST /api/upload/cover` (ADMIN) → Cloudinary upload, returns URL.

**Validation (Zod)**
- `title` 1–300, `author` 1–200, `isbn` optional unique, `allowedYears` array of 1–4 non-empty.
- `coverImage` valid URL.

**Rules**
- `totalCopies` kept in sync with `BookCopy` count (recompute on copy create/delete).
- Deleting a book with active loans → 409.
- Year restriction is **hard-enforced** in request creation, not just UI.

---

### 5.2 Student & Employee Management (Admin)

**Endpoints / Actions**
- `POST /api/admin/students` → create user + StudentProfile + email temp password.
- `POST /api/admin/employees` → create user + EmployeeProfile + email temp password.
- `GET /api/admin/students?session=&academicYear=&status=&search=`
- `GET /api/admin/students/:id`
- `PATCH /api/admin/students/:id` → edit roll/session/year/phone (correction; audit).
- `POST /api/admin/students/:id/suspend` → `status=SUSPENDED`, `banned=true`, email.
- `POST /api/admin/students/:id/reactivate` → `status=ACTIVE`, `banned=false`.
- `POST /api/admin/students/:id/borrow-access` (ADMIN/EMPLOYEE) → toggle `borrowAccess`.
- `DELETE /api/admin/users/:id` (ADMIN) → hard delete (cascade), audit.

**Rules**
- Unique `(session, roll)`.
- Suspended student cannot create requests; `borrowAccess=false` also blocks.
- Creating student sends email with temp password + login URL.
- All mutations write `AuditLog`.

---

### 5.3 Borrow Requests

**Student**
- `POST /api/requests` → create request.
  - Checks (in order):
    1. Student profile `ACTIVE` + `borrowAccess=true`.
    2. Book exists.
    3. `book.allowedYears.includes(student.academicYear)`.
    4. Active loan count < `student.maxLoans ?? settings.maxActiveLoans`.
    5. Unpaid fine sum ≤ `settings.maxFineBeforeBlock`.
    6. Available copy count > 0 (or waitlist — v1.1).
    7. No duplicate PENDING request for same book by same student.
- `GET /api/requests/my` → own requests (filter by status).
- `POST /api/requests/:id/cancel` → only if PENDING.

**Employee/Admin**
- `GET /api/requests?status=&year=&session=&page=`
- `POST /api/requests/:id/approve`
  - Body: `{ dueDate: ISO, copyId?: cuid }`
  - Validate `dueDate <= now + settings.maxLoanDays`.
  - Transaction: create Loan, update Request → APPROVED, set Copy → ISSUED.
  - Email student: approved + due date.
- `POST /api/requests/:id/reject`
  - Body: `{ reason: string }` (required, 1–300 chars).
  - Update Request → REJECTED, email student.
- `POST /api/requests/:id/fulfill` → mark FULFILLED after physical handover (if separate from approve; v1 can merge into approve).

**Statuses:** `PENDING → APPROVED | REJECTED | CANCELLED | EXPIRED`; `APPROVED → FULFILLED`.

**Expiry job:** PENDING requests older than 7 days → EXPIRED (cron).

---

### 5.4 Loans

**Employee/Admin**
- `GET /api/loans?status=&studentId=&overdue=true&page=`
- `POST /api/loans/:id/return`
  - Body: `{ condition: "good"|"fair"|"poor"|"lost" }`
  - Compute `daysOverdue = max(0, ceil((now - dueDate)/day) - gracePeriodDays)`.
  - `fineAmount = daysOverdue * finePerDay`.
  - Transaction: Loan → RETURNED, Copy → AVAILABLE/DAMAGED/LOST, create Fine if > 0.
  - Email student if fine issued.
- `POST /api/loans/:id/extend`
  - Body: `{ days: number }`
  - Validate `loan.extensions < settings.maxExtensions` and `days <= settings.extensionDays`.
  - Update `dueDate += days`, `extensions += 1`.
- `POST /api/loans/:id/force-return` (ADMIN) → return regardless of condition, optional waive fine.
- `POST /api/loans/:id/mark-lost` (ADMIN/EMPLOYEE) → Loan → LOST, Copy → LOST, fine = replacement cost (configurable; default flat amount).

**Statuses:** `ACTIVE → RETURNED | OVERDUE | LOST`. `OVERDUE` set by cron when `dueDate < now` and still ACTIVE.

**Student**
- `GET /api/loans/my` → own active + history.

---

### 5.5 Fines

- `GET /api/fines?status=&studentId=&page=`
- `POST /api/fines/:id/pay` (ADMIN/EMPLOYEE) → status PAID, `paidAt`, `recordedById`.
- `POST /api/fines/:id/waive` (ADMIN) → status WAIVED, `waivedReason` required.
- `GET /api/fines/my` (STUDENT) → own fines + total unpaid.
- Fine calculation is **server-side only**; client never sends amount.

---

### 5.6 Promotion (Admin)

- `POST /api/admin/promotions/preview`
  - Body: `{ session, mode: "FULL"|"SINGLE_YEAR", fromYear? }`
  - Returns counts per transition + list of blocked students (active loans/unpaid fines).
- `POST /api/admin/promotions/execute`
  - Body: `{ session, mode, fromYear?, graduateFourth: boolean, overrideOverdue: boolean }`
  - Transaction:
    - year 1→2, 2→3, 3→4 (`academicYear += 1`, `promotedAt = now`).
    - year 4 → `status=GRADUATED`, `graduatedAt=now`, `borrowAccess=false` (if `graduateFourth`).
    - Create `PromotionBatch` with `snapshot` JSON.
  - Blocked if any student has active/overdue loans or unpaid fines unless `overrideOverdue=true`.
  - Email each promoted student (`ACCOUNT_PROMOTED`).
  - Audit log `PROMOTE_BATCH`.
- `GET /api/admin/promotions` → batch history.
- `POST /api/admin/students/:id/promote` → single-student manual promotion (audit).

**Important:** Promotion does **not** create new accounts. Same `User` + `StudentProfile`, `academicYear` changes. Book access widens immediately.

---

### 5.7 Graduated Purge (Admin)

- `POST /api/admin/graduated/purge`
  - Body: `{ session, dryRun: boolean, confirmText: string }`
  - `confirmText` must equal `"PURGE <session>"`.
  - Find `StudentProfile` where `session` + `status=GRADUATED`.
  - Block if any have active/overdue loans or unpaid fines.
  - `dryRun=true` → return count + emails (no delete).
  - `dryRun=false` → export snapshot to `AuditLog` metadata, then `deleteMany` users (cascade deletes profile, requests, loans, fines).
  - Audit `PURGE_GRADUATES`.
- `GET /api/admin/graduated?session=` → list graduates eligible for purge.

**Recommendation:** Before delete, generate CSV/JSON archive of graduates (name, email, roll, session, loan history) and store in Cloudinary or return as download.

---

### 5.8 Library Settings (Admin)

- `GET /api/settings`
- `PATCH /api/settings`
  - Fields: `maxLoanDays`, `maxActiveLoans`, `finePerDay`, `maxFineBeforeBlock`, `gracePeriodDays`, `maxExtensions`, `extensionDays`.
  - Zod: positive numbers, sane bounds (e.g., `maxLoanDays` 1–60, `finePerDay` 0–1000).
  - Audit `SETTINGS_UPDATE`.

Singleton row `id=1`; upsert on first access.

---

### 5.9 Notifications

- `GET /api/notifications/my?unread=true`
- `POST /api/notifications/:id/read`
- `POST /api/notifications/read-all`
- `POST /api/admin/announcements` (ADMIN) → create Announcement + fan-out Notification to all active users (or by year/role).
- `GET /api/admin/announcements`

**Notification types:** `REQUEST_APPROVED`, `REQUEST_REJECTED`, `BOOK_DUE_SOON`, `BOOK_OVERDUE`, `FINE_ISSUED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_PROMOTED`, `ANNOUNCEMENT`.

**Delivery:** in-app row always; email for high-priority (approval, rejection, fine, suspension, promotion, announcement). Use a `notify(userId, type, title, message, { email?: boolean })` helper.

---

### 5.10 Audit Logs (Admin)

- `GET /api/admin/audit?actorId=&action=&entityType=&from=&to=&page=`
- Written by `logAudit(actorId, action, entityType, entityId, metadata?)`.
- Actions (minimum set):
  - `BOOK_CREATE`, `BOOK_UPDATE`, `BOOK_DELETE`, `COPY_ADD`, `COPY_DELETE`
  - `STUDENT_CREATE`, `EMPLOYEE_CREATE`, `USER_SUSPEND`, `USER_REACTIVATE`, `USER_DELETE`
  - `BORROW_ACCESS_TOGGLE`
  - `REQUEST_APPROVE`, `REQUEST_REJECT`
  - `LOAN_RETURN`, `LOAN_EXTEND`, `LOAN_FORCE_RETURN`, `LOAN_LOST`
  - `FINE_PAY`, `FINE_WAIVE`
  - `PROMOTE_BATCH`, `PROMOTE_SINGLE`
  - `PURGE_GRADUATES`
  - `SETTINGS_UPDATE`
  - `ANNOUNCEMENT_CREATE`

---

### 5.11 Dashboard Analytics (Admin; limited for Employee)

- `GET /api/admin/dashboard/summary`
  - totals: books, copies, available, active loans, overdue loans, pending requests, unpaid fines sum.
- `GET /api/admin/dashboard/year-wise?from=&to=` → borrow count per academic year.
- `GET /api/admin/dashboard/category-wise` → borrow count per category.
- `GET /api/admin/dashboard/top-books?limit=5`
- `GET /api/admin/dashboard/fines?from=&to=` → collected vs unpaid.
- `GET /api/admin/dashboard/overdue-list` → top 20 overdue loans.

Employee dashboard: only pending requests, overdue list, today's returns.

---

## 6. Cross-Cutting Concerns

### 6.1 Validation
- Every Server Action / Route Handler validates input with Zod before touching Prisma.
- Return typed errors: `{ error: string, code: string }` with HTTP 400/403/404/409/422.
- Error codes: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `VALIDATION_ERROR`, `POLICY_VIOLATION`.

### 6.2 Transactions
- Approve request, return loan, promotion execute, purge → `prisma.$transaction`.
- Recompute `Book.totalCopies` inside copy create/delete transaction.

### 6.3 Concurrency
- Approve request: select available copy with `FOR UPDATE` semantics (Prisma: use `updateMany` with status guard or raw `SELECT ... FOR UPDATE SKIP LOCKED`).
- Prevent double-approve: guard `status=PENDING` in update `where`.

### 6.4 Email (Nodemailer + Gmail App Password)
- Templates: credentials, password reset, request approved, request rejected, due soon, overdue, fine issued, suspended, promoted, announcement.
- All sends are fire-and-forget with try/catch + log; never block the main transaction.
- Env: `GMAIL_USER`, `GMAIL_APP_PASSWORD`.

### 6.5 Cloudinary
- Folders: `bangla-library/covers`, `bangla-library/avatars`, `bangla-library/archives`.
- Max file size 2MB, mime image/*.
- Returns `secure_url` stored in `Book.coverImage` / `User.image`.

### 6.6 Rate Limiting (recommended)
- Auth endpoints: 10 req/min/IP.
- Request creation: 5 req/min/student.
- Use Upstash Redis or in-memory LRU for v1.

### 6.7 Cron Jobs (Vercel Cron or external)
- `GET /api/cron/reminders` (daily 8:00 AM) — auth via `CRON_SECRET`.
  - Due in 3 days → `BOOK_DUE_SOON` notification + email.
  - Due today → reminder.
  - Overdue → set Loan `status=OVERDUE`, `BOOK_OVERDUE` notification + email.
- `GET /api/cron/expire-requests` (daily) — PENDING older than 7 days → EXPIRED.
- `GET /api/cron/overdue-fines` (daily) — recompute/ensure Fine rows for overdue loans (fine finalized on return; this job only sends reminders).

### 6.8 Security
- Role never accepted from client.
- All IDs validated as cuid.
- Students can only access own resources (`/my` endpoints or ownership check).
- SQL injection prevented by Prisma.
- Secrets in env only; `.env` not committed.
- Audit log immutable (no update/delete endpoints).
- Purge requires typed confirmation + dry run.

### 6.9 Observability
- Structured logs for actions (actor, action, entity, result).
- Error tracking (Sentry optional).
- Audit log is the source of truth for sensitive ops.

---

## 7. API Route Map (Summary)
AUTH
/api/auth/* (Better-Auth)

BOOKS
GET /api/books
GET /api/books/:id
POST /api/books ADMIN
PATCH /api/books/:id ADMIN
DELETE /api/books/:id ADMIN
POST /api/books/:id/copies ADMIN
DELETE /api/books/:id/copies/:copyId ADMIN
POST /api/upload/cover ADMIN

USERS (ADMIN)
POST /api/admin/students
POST /api/admin/employees
GET /api/admin/students
GET /api/admin/students/:id
PATCH /api/admin/students/:id
POST /api/admin/students/:id/suspend
POST /api/admin/students/:id/reactivate
POST /api/admin/students/:id/borrow-access ADMIN|EMPLOYEE
POST /api/admin/students/:id/promote ADMIN
DELETE /api/admin/users/:id ADMIN

REQUESTS
POST /api/requests STUDENT
GET /api/requests/my STUDENT
POST /api/requests/:id/cancel STUDENT
GET /api/requests ADMIN|EMPLOYEE
POST /api/requests/:id/approve ADMIN|EMPLOYEE
POST /api/requests/:id/reject ADMIN|EMPLOYEE

LOANS
GET /api/loans ADMIN|EMPLOYEE
GET /api/loans/my STUDENT
POST /api/loans/:id/return ADMIN|EMPLOYEE
POST /api/loans/:id/extend ADMIN|EMPLOYEE
POST /api/loans/:id/force-return ADMIN
POST /api/loans/:id/mark-lost ADMIN|EMPLOYEE

FINES
GET /api/fines ADMIN|EMPLOYEE
GET /api/fines/my STUDENT
POST /api/fines/:id/pay ADMIN|EMPLOYEE
POST /api/fines/:id/waive ADMIN

PROMOTIONS
POST /api/admin/promotions/preview ADMIN
POST /api/admin/promotions/execute ADMIN
GET /api/admin/promotions ADMIN

GRADUATED
GET /api/admin/graduated ADMIN
POST /api/admin/graduated/purge ADMIN

SETTINGS
GET /api/settings ADMIN|EMPLOYEE
PATCH /api/settings ADMIN

NOTIFICATIONS
GET /api/notifications/my
POST /api/notifications/:id/read
POST /api/notifications/read-all
POST /api/admin/announcements ADMIN
GET /api/admin/announcements ADMIN

AUDIT
GET /api/admin/audit ADMIN

DASHBOARD
GET /api/admin/dashboard/summary
GET /api/admin/dashboard/year-wise
GET /api/admin/dashboard/category-wise
GET /api/admin/dashboard/top-books
GET /api/admin/dashboard/fines
GET /api/admin/dashboard/overdue-list

CRON
GET /api/cron/reminders CRON_SECRET
GET /api/cron/expire-requests CRON_SECRET


---

## 8. Business Rules (Consolidated)

1. Student can borrow only if `status=ACTIVE`, `borrowAccess=true`, no block-level unpaid fine, under loan limit, book allowed for their year.
2. Book `allowedYears` is authoritative; UI filtering is convenience only.
3. Due date set at approval; max = `settings.maxLoanDays` from approval time.
4. Employee can extend within `settings.maxExtensions` / `settings.extensionDays`; Admin can override.
5. Fine = `max(0, ceil((returnedAt - dueDate)/day) - gracePeriodDays) * finePerDay`.
6. Fine payment recorded manually; waive is Admin-only with reason.
7. Promotion changes `academicYear` on existing profile; never creates new users.
8. 4th year promotion → `GRADUATED`, `borrowAccess=false`.
9. Graduated purge only when no active loans and no unpaid fines; requires dry run + typed confirmation + audit snapshot.
10. Suspended user: cannot login (banned) and cannot borrow; loans remain visible to staff.
11. Deleting a book blocked if active/overdue loans exist.
12. Deleting a copy blocked if ISSUED/RESERVED.
13. All sensitive mutations write AuditLog.
14. Notifications: in-app always; email for high-priority events.

---

## 9. Environment Variables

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