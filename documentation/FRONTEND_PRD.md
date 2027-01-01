# Frontend PRD — Bangla Department Library, Rajshahi College

**Version:** 1.0  
**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Better-Auth React Client, Zod, TanStack Query, Zustand, Motion  
**Scope:** Frontend application (routing, role-based shells, pages, forms, data visualization, API integration, error/loading states, accessibility)  
**Companion Docs:** [BACKEND_PRD.md](./BACKEND_PRD.md), [BACKEND_EXECUTION_GUIDE.md](./BACKEND_EXECUTION_GUIDE.md)

---

## 1. Goals

- Deliver dedicated, role-scoped interfaces for **ADMIN**, **EMPLOYEE**, and **STUDENT** protected by `proxy.ts` and server session checks.
- Reflect **year-based book access** cleanly in the student catalog while reinforcing that server enforcement is authoritative.
- Provide an intuitive, low-friction **desk workflow** for employees and admins (pending requests → due date assignment → returns → fine collection).
- Make high-risk admin operations (**batch promotion**, **graduated student purge**, **user suspension/deletion**, **fine waivers**) safe through previews, dry runs, typed confirmations, and clear impact summaries.
- Surface real-time operational visibility via **Admin analytics dashboards** and **Employee desk summaries**.
- Deliver an uncluttered **in-app notification center** and **announcement composer**.
- Support **Bangla and English book metadata** (titles, authors, categories) seamlessly with crisp typography and responsive layouts for desktop library desks and student mobile devices.
- Use restrained, purposeful Motion transitions to improve continuity across page, card, list, modal, drawer, notification, and status transitions without blocking usability or accessibility.

---

## 2. Non-Goals (v1)

- No public/unauthenticated catalog or self-registration UI (public signup is disabled; accounts are created by Admin).
- No online payment checkout UI (fines are settled offline and recorded manually by Employee/Admin).
- No multi-department switcher UI (Bangla Department only).
- No SMS preferences UI.
- No standalone mobile app or PWA offline sync.

---

## 3. Route Architecture & Access Control

Route protection is enforced at the edge/request layer in [proxy.ts](../proxy.ts) and verified on the server in layouts/pages:

| Route Group | Allowed Roles | Unauthenticated Redirect | Unauthorized Redirect |
|---|---|---|---|
| `/sign-in`, `/forgot-password`, `/reset-password`, `/verify-email` | Public (unauthenticated) | — | Redirects signed-in user to role home (`/admin`, `/employee`, or `/student`) |
| `/change-password` | Authenticated (`mustChangePassword` or voluntary) | `/sign-in` | — |
| `/unauthorized` | Authenticated | `/sign-in` | — |
| `/student/*` | `STUDENT` | `/sign-in?redirect=...` | `/unauthorized` |
| `/employee/*` | `EMPLOYEE`, `ADMIN` | `/sign-in?redirect=...` | `/unauthorized` |
| `/admin/*` | `ADMIN` | `/sign-in?redirect=...` | `/unauthorized` |

### 3.1 Complete Route Map

**Auth & Entry**
- `/` — Role-aware entry redirect (`/sign-in` if logged out; `/change-password` if `mustChangePassword=true`; otherwise `/admin`, `/employee`, or `/student`).
- `/sign-in` — Email + password login form, link to `/forgot-password`. No signup link.
- `/forgot-password` — Request password reset email.
- `/reset-password` — Tokenized password reset form.
- `/verify-email` — Email verification status/confirmation landing page.
- `/change-password` — Mandatory first-login password update screen when `user.mustChangePassword === true`.
- `/unauthorized` — Clean 403 screen with link back to the user's permitted portal.

**Student Portal (`/student/*`)**
- `/student` — Overview (borrow eligibility status, active loans count vs limit, unpaid fines summary, recent notifications, quick links).
- `/student/catalog` — Year-filtered book catalog with search, category filter, availability filter, and pagination.
- `/student/catalog/[id]` — Book detail page (cover, metadata, allowed years, available copy count, "Request to Borrow" action).
- `/student/requests` — My borrow requests (status filter tabs, rejection reason display, cancel pending request).
- `/student/loans` — Active loans (due dates, overdue indicator, extension count) and loan history.
- `/student/fines` — Total unpaid fine banner + itemized fine history (`UNPAID`, `PAID`, `WAIVED`).
- `/student/notifications` — Full notification inbox + mark read / mark all read.

**Employee Portal (`/employee/*`)**
- `/employee` — Library Desk Overview (pending requests count, overdue loans list, today's returns count, quick-action shortcuts).
- `/employee/requests` — Borrow request queue (filter by status, year, session; approve with due date & optional copy selection; reject with reason).
- `/employee/loans` — Active, overdue, returned, and lost loans table (record return with condition, extend due date within policy, mark lost).
- `/employee/fines` — Fine ledger (filter by status/student; record manual payment).
- `/employee/catalog` — Read-only full catalog view across all years (search, year filter, category, availability, copy status inspection).
- `/employee/students` — Student lookup/borrow-access desk view (subject to backend read access — see Section 9).
- `/employee/notifications` — Notification inbox.

**Admin Portal (`/admin/*`)**
- `/admin` — Analytics Dashboard (KPI cards, year-wise & category-wise charts, top borrowed books, fine collection summary, top 20 overdue loans).
- `/admin/books` — Catalog management table (search, year, category, availability, delete book).
- `/admin/books/new` — Create book form + Cloudinary cover upload + initial copies builder.
- `/admin/books/[id]` — Edit book metadata & `allowedYears` + manage `BookCopy` list (add/delete copies with status guards).
- `/admin/students` — Student directory (filter by session, academic year, status, search; create student modal/drawer).
- `/admin/students/[id]` — Student detail view (edit roll/session/year/phone, toggle `borrowAccess`, suspend/reactivate, reset password, single-student promote, delete user, view loans/fines).
- `/admin/employees` — Create employee accounts (and manage employee directory — see Section 9).
- `/admin/requests` — Full borrow request management (same desk capabilities as Employee).
- `/admin/loans` — Full loan management (includes Admin-only **Force Return** with optional fine handling).
- `/admin/fines` — Full fine ledger (includes Admin-only **Waive Fine** with required reason).
- `/admin/promotions` — Academic Promotion console (preview, execute FULL or SINGLE_YEAR, override toggle, batch history + snapshot viewer).
- `/admin/graduated` — Graduated student directory & **Purge Console** (eligibility list, mandatory dry run, JSON/CSV snapshot download, typed `"PURGE <session>"` confirmation).
- `/admin/announcements` — Broadcast announcement composer (target by role/year, optional expiry) + sent announcement history.
- `/admin/audit` — Immutable Audit Log explorer (filter by actor, action, entityType, date range; inspect JSON metadata).
- `/admin/settings` — Library policy settings form (`maxLoanDays`, `maxActiveLoans`, `finePerDay`, `maxFineBeforeBlock`, `gracePeriodDays`, `maxExtensions`, `extensionDays`, `lostBookFine`).
- `/admin/notifications` — Notification inbox.

---

## 4. Visual Direction & Design System

### 4.1 Aesthetic Identity
- **Theme:** Scholarly Archive & Modern Institutional Library (Bangla Department, Rajshahi College).
- **Palette:** Warm parchment/off-white background (`#FAF8F5`) with crisp white elevated cards (`#FFFFFF`), deep heritage ink text (`#18181B`), academic emerald primary (`#0F5132` / `#14532D`) paired with warm terracotta/amber accents (`#B45309`) for due-soon warnings and crimson (`#B91C1C`) for overdue/blocked states. Support dark mode cleanly via CSS variables in `app/globals.css`.
- **Typography:**
  - Latin UI & numerals: `Geist` (`--font-geist-sans`) and `Geist Mono` (`--font-geist-mono`) for roll numbers, ISBNs, accession numbers, and tabular fine amounts (`tabular-nums`).
  - Bangla script support: Load `Noto Sans Bengali` or `Hind Siliguri` via `next/font/google` as a fallback font variable so Bangla book titles, author names, and notices render with proper ligatures and balanced line height.
- **Density & Layout:**
  - Desk-facing views (`/admin/*`, `/employee/*`) prioritize scannable tables, sticky action bars, slide-over drawers/modals for quick approvals/returns, and keyboard-friendly search inputs.
  - Student-facing views (`/student/*`) prioritize cover-led book cards, clear eligibility banners, and plain-language status badges.

### 4.2 Shared UI Primitives
Build a cohesive internal UI kit (Tailwind CSS v4 + accessible primitives such as Radix UI or Headless UI + Lucide icons):
- **App Shell:** Collapsible left sidebar (desktop) / drawer (mobile), sticky top bar with role badge, user avatar/initials, notification bell with unread count badge and dropdown preview, and sign-out action.
- **Status Badges (consistent mapping across all portals):**
  - Student: `ACTIVE` (green), `SUSPENDED` (red), `GRADUATED` (slate/indigo)
  - Request: `PENDING` (amber), `APPROVED` (blue), `FULFILLED` (emerald), `REJECTED` (red), `CANCELLED` (neutral), `EXPIRED` (neutral)
  - Loan: `ACTIVE` (blue), `RETURNED` (emerald), `OVERDUE` (red), `LOST` (dark red/purple)
  - Fine: `UNPAID` (red), `PAID` (emerald), `WAIVED` (slate)
  - Copy: `AVAILABLE` (emerald), `ISSUED` (blue), `RESERVED` (amber), `DAMAGED` (orange), `LOST` (red)
- **Data Table:** Column sorting (where supported), empty state illustration/message, skeleton rows, and standardized pagination footer bound to `{ page, limit, total, totalPages }`.
- **Confirmation Dialogs:** Standard modal for destructive actions; typed-confirmation variant for Graduated Purge.
- **Toast / Feedback System:** Non-blocking success toasts and inline form/banner error display mapped from backend `ApiError`.

---

## 5. Screen-by-Screen Functional Specifications

### 5.1 Authentication & Onboarding

1. **Sign In (`/sign-in`)**
   - Fields: `email` (required, valid email), `password` (required).
   - Calls Better-Auth `signIn.email`.
   - Handles suspended/banned users cleanly (displays ban/suspension message instead of generic failure) and unverified email errors.
   - Respects `?redirect=` query param on success if role permits; otherwise redirects by role (`ADMIN` → `/admin`, `EMPLOYEE` → `/employee`, `STUDENT` → `/student`).
   - Shows a subtle notice: *"Accounts are issued by the Department Library Administrator. Contact the library office if you need access."*

2. **First-Login Password Change (`/change-password`)**
   - Enforced automatically by `proxy.ts` when `session.user.mustChangePassword === true`.
   - Hides main portal navigation when forced so user cannot bypass before updating password.
   - Fields: `currentPassword`, `newPassword`, `confirmPassword` (min length matching Better-Auth config).
   - Upon success, clears `mustChangePassword` and redirects to role home. *(See Section 9 for backend endpoint alignment.)*

3. **Forgot Password & Reset Password (`/forgot-password`, `/reset-password`)**
   - Calls Better-Auth `forgetPassword` and `resetPassword` with token from URL query string.
   - Clear invalid/expired token error state with link to request a new reset email.

4. **Verify Email (`/verify-email`)**
   - Processes verification token from Better-Auth email link and provides direct "Continue to Sign In" CTA.

---

### 5.2 Student Portal (`/student/*`)

1. **Student Overview (`/student`)**
   - **Borrow Eligibility Banner:** Evaluates visible student state (active loans vs limit, unpaid fine total, `borrowAccess`, `status`). Clearly indicates if borrowing is blocked and why.
   - **Summary Cards:** Active Loans, Overdue Loans (highlighted if > 0), Pending Requests, Total Unpaid Fines (`৳`).
   - **Due Soon / Overdue Alert List:** Highlights active loans due within 3 days or already overdue.
   - **Recent Unread Notifications:** Top 5 unread items from `GET /api/notifications/my?unread=true&limit=5`.

2. **Student Book Catalog (`/student/catalog`)**
   - Backed by `GET /api/books` (backend automatically restricts results to books where `allowedYears` includes student's `academicYear`).
   - **Controls:**
     - Search input (title or author, debounced 300ms)
     - Category filter dropdown
     - Availability toggle/select (`All`, `Available Now`, `Unavailable`)
     - Page size / pagination controls
   - **Header Context Pill:** Shows *"Showing books for Academic Year {N}"* so students understand why only their year's syllabus/collection appears.
   - **Book Card:** Cover image (with clean typographic fallback if `coverImage` is null), Title, Author, Category pill, Allowed Years pills, Availability indicator (`X of Y available`), link to `/student/catalog/[id]`.

3. **Book Detail & Borrow Request (`/student/catalog/[id]`)**
   - Backed by `GET /api/books/:id`. Handles `403 FORBIDDEN` gracefully if a student navigates directly to a book outside their academic year.
   - Displays full metadata (`title`, `author`, `isbn`, `publisher`, `edition`, `category`, `description`, `allowedYears`, `availableCopies` / `totalCopies`).
   - **Borrow Request Action:**
     - Button disabled with explanatory tooltip/inline message if `availableCopies === 0` or student already has a `PENDING` request for this book (cross-checked via `GET /api/requests/my`).
     - Opens confirmation modal with optional `note` textarea (max 500 chars).
     - Submits `POST /api/requests` (`{ bookId, note? }`).
     - Maps backend `POLICY_VIOLATION` / `CONFLICT` messages verbatim (e.g., *"Active loan limit reached"*, *"Unpaid fine limit reached"*, *"Borrowing is currently blocked"*).

4. **My Borrow Requests (`/student/requests`)**
   - Backed by `GET /api/requests/my`.
   - Client-side status filter tabs: `All`, `PENDING`, `APPROVED`, `FULFILLED`, `REJECTED`, `CANCELLED`, `EXPIRED`.
   - Displays book title, requested date, student note, status badge, assigned `dueDate` (when approved), and `rejectionReason` (when rejected).
   - **Cancel Action:** On `PENDING` rows, "Cancel Request" button with confirmation → `POST /api/requests/:id/cancel`.

5. **My Loans (`/student/loans`)**
   - Backed by `GET /api/loans/my`.
   - Split into **Current Loans (`ACTIVE`, `OVERDUE`)** and **Loan History (`RETURNED`, `LOST`)**.
   - Shows book title, copy `accessionNo`, `issuedAt`, `dueDate`, countdown or days overdue badge, `extensions` count, `returnedAt`, and linked `fine` badge if applicable.

6. **My Fines (`/student/fines`)**
   - Backed by `GET /api/fines/my` (`{ fines, totalUnpaid }`).
   - Prominent **Total Unpaid Fine** summary card with guidance to pay at the Bangla Department Library desk.
   - Table of fines: Book title, `daysOverdue`, `amount`, `status` (`UNPAID`, `PAID`, `WAIVED`), `paidAt`, `waivedReason`.

---

### 5.3 Employee Desk Portal (`/employee/*`)

> Note: `ADMIN` users can also access `/employee/*` routes per `proxy.ts`.

1. **Desk Overview (`/employee`)**
   - Backed by `GET /api/admin/dashboard/employee` (`{ pendingRequests, overdueLoans, todayReturns }`).
   - **3 Top Metric Cards:** Pending Requests (links to `/employee/requests?status=PENDING`), Overdue Loans, Returns Recorded Today.
   - **Overdue Loans Action Table:** Lists overdue loans sorted by oldest `dueDate` first, with student name/email, book title, due date, and quick "Process Return" / "Mark Lost" actions.

2. **Borrow Requests Queue (`/employee/requests`)**
   - Backed by `GET /api/requests?status=&year=&session=&page=&limit=`.
   - Filters: Status (`PENDING`, `APPROVED`, `REJECTED`, etc.), Academic Year (`1–4`), Session, Pagination.
   - **Approve Modal (`POST /api/requests/:id/approve`):**
     - Fetches `GET /api/settings` to display & enforce `maxLoanDays` cap in the date picker (`max = today + settings.maxLoanDays`).
     - Fetches `GET /api/books/:bookId` to optionally let staff select a specific `AVAILABLE` copy (`copyId`), or leave blank for automatic concurrency-safe assignment.
     - Sends `{ dueDate: ISO8601, copyId? }`. Handles `409 CONFLICT` if another staff member approved simultaneously or no copy remains.
   - **Reject Modal (`POST /api/requests/:id/reject`):**
     - Required `reason` field (1–300 chars with live character counter).

3. **Loans Management (`/employee/loans`)**
   - Backed by `GET /api/loans?status=&studentId=&overdue=&page=&limit=`.
   - Tabs/filters: `All`, `Active`, `Overdue`, `Returned`, `Lost` + filter by `studentId`.
   - Row Actions:
     - **Return (`POST /api/loans/:id/return`):** Modal with required `condition` selector (`good`, `fair`, `poor`, `lost`). Displays live estimated overdue calculation hint (read-only informational preview using `LibrarySettings`, noting final fine is computed server-side).
     - **Extend Due Date (`POST /api/loans/:id/extend`):** Modal with `days` integer input bounded by `settings.extensionDays`; disabled if `loan.extensions >= settings.maxExtensions`.
     - **Mark Lost (`POST /api/loans/:id/mark-lost`):** Confirmation modal with optional `replacementCost` (defaults to `settings.lostBookFine` if omitted).
     - *(Admin-only when accessed via `/admin/loans` or role-gated button)* **Force Return (`POST /api/loans/:id/force-return`)**.

4. **Fines Desk (`/employee/fines`)**
   - Backed by `GET /api/fines?status=&studentId=&page=&limit=`.
   - Filters: Status (`UNPAID`, `PAID`, `WAIVED`), Student ID.
   - **Record Payment (`POST /api/fines/:id/pay`):** Confirmation dialog showing student name, book title, overdue days, and fine amount; records offline cash/desk payment.

5. **Employee Catalog (`/employee/catalog`)**
   - Read-only view backed by `GET /api/books` and `GET /api/books/:id`.
   - Shows all years' books, copy accession numbers/barcodes, and copy statuses (`AVAILABLE`, `ISSUED`, `DAMAGED`, `LOST`).

---

### 5.4 Admin Portal (`/admin/*`)

Includes full access to Requests, Loans (with **Force Return**), and Fines (with **Waive Fine** modal requiring `waivedReason` 1–300 chars via `POST /api/fines/:id/waive`), plus the following Admin-exclusive modules:

1. **Analytics Dashboard (`/admin`)**
   - Backed by:
     - `GET /api/admin/dashboard/summary` → 7 KPI metrics (`books`, `copies`, `availableCopies`, `activeLoans`, `overdueLoans`, `pendingRequests`, `unpaidFines`).
     - `GET /api/admin/dashboard/year-wise?from=&to=` → Bar chart of borrow counts across Years 1–4 with date-range filter.
     - `GET /api/admin/dashboard/category-wise` → Horizontal bar / donut chart of borrows by book category.
     - `GET /api/admin/dashboard/top-books?limit=5` → Top borrowed books leaderboard (`title`, `author`, `borrowCount`).
     - `GET /api/admin/dashboard/fines?from=&to=` → Stacked/grouped comparison of `collected`, `unpaid`, and `waived` fine totals with date-range filter.
     - `GET /api/admin/dashboard/overdue-list` → Top 20 overdue loans with direct links to student & loan actions.

2. **Book & Copy Management (`/admin/books`, `/admin/books/new`, `/admin/books/[id]`)**
   - **List (`/admin/books`):** Search, category, year, availability filters, pagination, and Delete action (`DELETE /api/books/:id` with `409 CONFLICT` explanation if active/overdue loans exist).
   - **Create (`/admin/books/new`):**
     - Validated against `createBookSchema` (`title` 1–300, `author` 1–200, optional `isbn`, `publisher`, `edition`, `category`, `description`, `allowedYears` min 1 of `[1,2,3,4]`).
     - **Cover Upload Widget:** Drag-and-drop or file picker (`image/*`, max 2MB client-side pre-check), uploads via `POST /api/upload/cover` (`FormData` with `file`), displays upload progress + preview, populates `coverImage` with returned `url`.
     - **Initial Copies Builder:** Dynamic list of `{ accessionNo, barcode? }` rows submitted with book creation.
   - **Edit & Copies (`/admin/books/[id]`):**
     - `PATCH /api/books/:id` to update metadata, cover image, and `allowedYears`.
     - **Copies Table:** Lists every `BookCopy` (`accessionNo`, `barcode`, `status`, `condition`).
     - **Add Copy (`POST /api/books/:id/copies`):** Inline form for `accessionNo`, optional `barcode`, and `condition` (`good`, `fair`, `poor`).
     - **Delete Copy (`DELETE /api/books/:id/copies/:copyId`):** Disabled/blocked if copy is `ISSUED` or `RESERVED`.

3. **Student Management (`/admin/students`, `/admin/students/[id]`)**
   - **Directory (`/admin/students`):**
     - Backed by `GET /api/admin/students?session=&academicYear=&status=&search=&page=&limit=`.
     - Filters: Search (name, email, roll), Session (e.g. `2023-2024`), Academic Year (`1–4`), Status (`ACTIVE`, `SUSPENDED`, `GRADUATED`).
     - **Create Student Drawer/Modal (`POST /api/admin/students`):** Fields `name`, `email`, `roll`, `session`, `academicYear` (1–4), optional `phone`, `guardianPhone`. Shows clear banner upon creation that a temporary password email has been dispatched to the student. Handles `409 CONFLICT` on duplicate `(session, roll)`.
   - **Student Detail (`/admin/students/[id]`):**
     - Backed by `GET /api/admin/students/:id`.
     - **Profile Correction Form (`PATCH /api/admin/students/:id`):** Update `roll`, `session`, `academicYear`, `phone`, `guardianPhone`.
     - **Borrow Access Switch (`POST /api/admin/students/:id/borrow-access`):** Instant toggle `{ borrowAccess: boolean }`.
     - **Account Controls:**
       - Suspend (`POST /api/admin/users/:userId/suspend`) / Reactivate (`POST /api/admin/users/:userId/reactivate`) with confirmation.
       - Send Password Reset (`POST /api/admin/users/:userId/reset-password`).
       - Single-Student Promote (`POST /api/admin/students/:id/promote`).
       - Hard Delete User (`DELETE /api/admin/users/:userId`) with strong warning about cascade deletion of profile/loans/fines.
     - **Tabs:** Student's Loans & Student's Fines.

4. **Employee Management (`/admin/employees`)**
   - **Create Employee Form (`POST /api/admin/employees`):** `name`, `email`, optional `phone`, `designation`. Displays confirmation that temporary credentials were emailed.
   - **Employee Directory & Controls:** Lists employees with Suspend / Reactivate / Reset Password / Delete actions (`POST /api/admin/users/:id/...`, `DELETE /api/admin/users/:id`). *(Requires `GET /api/admin/employees` — see Section 9.)*

5. **Academic Promotion Console (`/admin/promotions`)**
   - **Step 1 — Configure & Preview (`POST /api/admin/promotions/preview`):**
     - Inputs: `session` (required), `mode` (`FULL` | `SINGLE_YEAR`), `fromYear` (required if `SINGLE_YEAR`).
     - Displays transition breakdown (`1→2`, `2→3`, `3→4`, `4→GRADUATED`) and total affected count.
     - Highlights **Blocked Students Table** (students with `activeLoans > 0` or `unpaidFines > 0`).
   - **Step 2 — Execute (`POST /api/admin/promotions/execute`):**
     - Options: `graduateFourth` (boolean, default true — warns that 4th year students become `GRADUATED` with `borrowAccess=false`), `overrideOverdue` (boolean — disabled/warned unless explicitly checked when blocked students exist).
     - Emphasizes that existing accounts are preserved (`academicYear` updates in place).
   - **Batch History (`GET /api/admin/promotions`):**
     - Lists past `PromotionBatch` records (`session`, `fromYear`, `totalCount`, `promotedBy`, `promotedAt`) with modal to inspect the JSON `snapshot`.

6. **Graduated Purge Console (`/admin/graduated`)**
   - **Eligible Graduates List (`GET /api/admin/graduated?session=`):**
     - Filter by `session`. Displays graduated students, graduation date, and whether any lingering active loans or unpaid fines block purge.
   - **Multi-Step Safety Workflow (`POST /api/admin/graduated/purge`):**
     1. **Run Dry Run (`dryRun: true`):** Required first step. Displays exact count of accounts to be deleted and full pre-purge snapshot.
     2. **Download Archive:** Client-side export button generating a downloadable `.json` or `.csv` file directly from the dry-run `snapshot` so the admin has a local backup before deletion.
     3. **Typed Confirmation & Execute (`dryRun: false`):** Requires typing exact string `"PURGE <session>"` into confirmation input before the "Permanently Purge Graduates" button unlocks.

7. **Announcements (`/admin/announcements`)**
   - Backed by `GET /api/admin/announcements` and `POST /api/admin/announcements`.
   - Composer fields: `title` (1–200), `body` (1–5000), optional `roleTarget` (`ADMIN` | `EMPLOYEE` | `STUDENT`), optional `yearTarget` (`1–4`), optional `expiresAt` (datetime).
   - Notes clearly that publishing creates in-app notifications and dispatches emails to matching recipients.
   - History table showing past announcements, targeting badges, and timestamps.

8. **Audit Logs (`/admin/audit`)**
   - Backed by `GET /api/admin/audit?actorId=&action=&entityType=&from=&to=&page=&limit=`.
   - Read-only immutable log viewer.
   - Filter bar: `actorId`, `action` (dropdown of known actions from PRD + free-text), `entityType`, `from` / `to` ISO datetime pickers.
   - Expandable row or side drawer to pretty-print `metadata` JSON and show `ipAddress` and `entityId`.

9. **Library Settings (`/admin/settings`)**
   - Backed by `GET /api/settings` and `PATCH /api/settings`.
   - Numeric form fields matching `librarySettingsSchema`:
     - `maxLoanDays` (1–60)
     - `maxActiveLoans` (≥ 1)
     - `finePerDay` (0–1000, currency `৳`)
     - `maxFineBeforeBlock` (≥ 0, currency `৳`)
     - `gracePeriodDays` (≥ 0)
     - `maxExtensions` (≥ 0)
     - `extensionDays` (≥ 1)
     - `lostBookFine` (≥ 0, currency `৳`)
   - Shows inline validation bounds and dirty-state "Save Policy Settings" button.

---

### 5.5 Shared Notification Center (`/{role}/notifications` & Topbar Bell)

- **Topbar Bell Popover:** Polls or refreshes on navigation via `GET /api/notifications/my?unread=true&limit=5`. Shows unread count badge, notification type icon (`REQUEST_APPROVED`, `REQUEST_REJECTED`, `BOOK_DUE_SOON`, `BOOK_OVERDUE`, `FINE_ISSUED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_PROMOTED`, `ANNOUNCEMENT`), relative time, and "Mark all read" (`POST /api/notifications/read-all`).
- **Full Inbox Page:** Paginated list with "All" / "Unread only" toggle (`GET /api/notifications/my`), click-to-mark-read (`POST /api/notifications/:id/read`), and optional `link` navigation.

---

## 6. Frontend Architecture & Data Flow

### 6.1 Directory Structure (App Router)
```text
app/
├── (auth)/
│   ├── sign-in/page.tsx
│   ├── forgot-password/page.tsx
│   ├── reset-password/page.tsx
│   ├── verify-email/page.tsx
│   └── change-password/page.tsx
├── (portals)/
│   ├── student/
│   │   ├── layout.tsx          # Server role guard + Student shell
│   │   ├── page.tsx
│   │   ├── catalog/page.tsx
│   │   ├── catalog/[id]/page.tsx
│   │   ├── requests/page.tsx
│   │   ├── loans/page.tsx
│   │   ├── fines/page.tsx
│   │   └── notifications/page.tsx
│   ├── employee/
│   │   ├── layout.tsx          # Server role guard (EMPLOYEE|ADMIN) + Desk shell
│   │   ├── page.tsx
│   │   ├── requests/page.tsx
│   │   ├── loans/page.tsx
│   │   ├── fines/page.tsx
│   │   ├── catalog/page.tsx
│   │   └── notifications/page.tsx
│   └── admin/
│       ├── layout.tsx          # Server role guard (ADMIN) + Admin shell
│       ├── page.tsx
│       ├── books/...
│       ├── students/...
│       ├── employees/page.tsx
│       ├── requests/page.tsx
│       ├── loans/page.tsx
│       ├── fines/page.tsx
│       ├── promotions/page.tsx
│       ├── graduated/page.tsx
│       ├── announcements/page.tsx
│       ├── audit/page.tsx
│       ├── settings/page.tsx
│       └── notifications/page.tsx
├── unauthorized/page.tsx
└── page.tsx                    # Session-aware root redirect
```

### 6.2 Client API Layer (`lib/api-client.ts` & `lib/auth-client.ts`)
- Create a Better-Auth React client using `createAuthClient` from `better-auth/react`.
- Create a typed `apiFetch<T>(url, init?)` wrapper that:
  - Parses JSON responses and unwraps `{ error, code, details }` into a typed `ClientApiError`.
  - Redirects to `/sign-in` on `401 UNAUTHORIZED`.
  - Surfacing field-level Zod `details.fieldErrors` directly onto matching form inputs.
  - Displays user-friendly error banners for `POLICY_VIOLATION` (422) and `CONFLICT` (409).

### 6.3 State, Caching & URL Sync
- **TanStack Query (Server State):** Use `@tanstack/react-query` for API reads, mutation lifecycle, loading/error states, deduplication, caching, background refetching, and optimistic or invalidation-based updates.
  - Wrap the client application with a shared `QueryClientProvider`.
  - Use typed, centralized query-key factories for resources such as books, requests, loans, fines, notifications, students, and analytics.
  - Use `apiFetch<T>` as the query/mutation transport layer.
  - After successful writes, invalidate or update only the affected query scopes; refresh dashboard counters and all visible dependent lists as needed.
- **Zustand (Shared Client State):** Use Zustand only for shared, transient client-only state that cannot sensibly remain in a single component, such as open/closed UI state shared across distant components or a multi-step client workflow.
  - Keep server data/API responses, auth/session state, table filters, pagination, and URL state outside Zustand.
  - Use small stores and selectors; do not create a second cache or copy of TanStack Query data.
- **State Ownership:** Component-local React state is for isolated UI/form state. Next.js URL state owns deep-linkable filters and pagination. Better-Auth owns authentication state. TanStack Query owns server state. Zustand owns only explicitly shared transient client state.
- **Filterable Lists:** Sync search, status, year, session, and `page` query params with Next.js URL `searchParams` so browser back/forward and deep links (e.g., `/employee/requests?status=PENDING`) work out of the box.
- **Mutations:** Invalidate or update active TanStack Query resources immediately after mutations (`approve`, `reject`, `return`, `pay`, `waive`, `suspend`, etc.) so KPI counters and tables never display stale counts. Use `router.refresh()` only where Server Component rendering must also be refreshed.
- **Server-Sent Dates:** Format ISO timestamps in `Asia/Dhaka` (`UTC+6`) or user local timezone consistently, and send strict ISO 8601 strings with offset (`new Date().toISOString()`) for endpoints validated with `isoDateSchema` (`z.string().datetime({ offset: true })`).

### 6.4 Motion & Interaction Design
- Use the `motion` package through `motion/react` for frontend-only animation and transitions.
- Apply motion selectively to page/card entry, list additions/removals, modal/drawer open-close, notification popovers, button feedback, loading/error transitions, and status changes.
- Keep motion subtle and functional; avoid continuous decorative loops, excessive bounce, large moving surfaces, or animations that delay user actions.
- Respect `prefers-reduced-motion` with reduced or non-animated presentation.
- Preserve keyboard focus, Escape behavior, screen-reader semantics, and interaction timing while elements are animated.
- Do not use animation to change API behavior, validation, authorization, navigation, or mutation-completion semantics.

---

## 7. Non-Functional Requirements

- **Responsiveness:**
  - Desktop (`>= 1024px`): Persistent collapsible sidebar, multi-column KPI grids, full data tables.
  - Tablet/Mobile (`< 1024px`): Slide-out navigation drawer, responsive card-stacked views for student catalog/loans/fines and horizontally scrollable or card-adapted tables for staff operations.
- **Accessibility (WCAG 2.1 AA target):**
  - Proper `<label>` associations, `aria-invalid` + `aria-describedby` on form errors, keyboard-navigable modals/drawers (Escape to close, focus trap), and non-color-only status indicators (text labels + icons alongside colors).
  - Honor `prefers-reduced-motion`; do not rely on animation alone for focus, status, errors, or state changes.
- **Performance:**
  - Use `next/image` (configured for `res.cloudinary.com` in `next.config.ts`) for book covers and user avatars.
  - Debounce text search inputs (300ms) and cancel in-flight fetch requests via `AbortController` on rapid filter changes.
  - Keep Motion animations lightweight and short; avoid animating large unbounded lists or expensive layout surfaces.
- **Security:**
  - Never expose `ADMIN` or `EMPLOYEE` UI controls based solely on client state—every protected layout also checks `auth.api.getSession` on the server, and every mutation relies on backend `requireRole`.
  - Never accept or compute authoritative fine amounts on the client; always display server-persisted `Fine.amount`.

---

## 8. Backend Integration Notes & Minor Contract Gaps

During backend inspection, the following small gaps/quirks were identified and should be addressed alongside frontend build-out:

1. **`GET /api/books` `year` query param coercion:** `lib/validations/book.schema.ts` defines `year: bookYearSchema.optional()` without `z.coerce.number()`. Because URL `searchParams` are strings, passing `?year=2` currently triggers a `400 VALIDATION_ERROR`. Update `bookListSchema.year` to use `z.coerce.number().int().min(1).max(4).optional()` before wiring the frontend year filter.
2. **Employee Directory Listing (`GET /api/admin/employees`):** `POST /api/admin/employees` exists, and `POST /api/admin/users/:id/suspend|reactivate|reset-password` and `DELETE /api/admin/users/:id` accept any user ID, but there is currently no `GET /api/admin/employees` endpoint to populate the `/admin/employees` table. Add `GET /api/admin/employees` (paginated) or omit the employee list until added.
3. **Employee Student Lookup (`GET /api/admin/students`):** `POST /api/admin/students/:id/borrow-access` allows `ADMIN` and `EMPLOYEE`, whereas `GET /api/admin/students` currently requires `ADMIN` only. If employees need a standalone `/employee/students` lookup page to toggle `borrowAccess` outside of request/loan rows, allow `EMPLOYEE` read access on a scoped student search endpoint (or keep `borrowAccess` toggles embedded in request/loan detail drawers where `studentId` is already present).
4. **`mustChangePassword` Completion Flow:** `proxy.ts` enforces redirecting `mustChangePassword === true` users to `/change-password`, and `lib/auth.ts` defines `mustChangePassword` with `input: false`. Ensure the `/change-password` flow calls a dedicated server endpoint/action after Better-Auth `changePassword` succeeds to set `user.mustChangePassword = false` in Prisma (and refresh the Better-Auth session cookie cache).
5. **`next/image` Remote Patterns:** Add `res.cloudinary.com` to `images.remotePatterns` in [next.config.ts](../next.config.ts) before rendering Cloudinary book covers/avatars with `next/image`.
6. **Consistent Pagination Shapes:** Note that `/api/requests/my`, `/api/loans/my`, `/api/fines/my`, `/api/admin/announcements`, `/api/admin/promotions`, and `/api/admin/graduated` return raw arrays (or `{ fines, totalUnpaid }` for `/api/fines/my`), while `/api/books`, `/api/requests`, `/api/loans`, `/api/fines`, `/api/admin/students`, `/api/admin/audit`, and `/api/notifications/my` return `{ data, meta }`. Handle both shapes explicitly in `lib/api-client.ts`.

---

## 9. Recommended Delivery Order & Acceptance Checklist

1. **Foundation:** Design tokens & Bangla font in `app/layout.tsx` & `app/globals.css`, `next.config.ts` Cloudinary image config, `lib/auth-client.ts`, `lib/api-client.ts`, shared shell & UI primitives.
2. **Auth Flows:** `/sign-in`, `/forgot-password`, `/reset-password`, `/verify-email`, `/change-password`, `/unauthorized`, root redirect `/`.
3. **Student Portal:** Overview, year-filtered catalog, book detail + borrow request modal, my requests + cancel, my loans, my fines, notifications.
4. **Employee Desk:** Desk overview, borrow request approval/rejection modals, loans return/extend/lost workflows, fine payment recording, read-only catalog.
5. **Admin Core Operations:** Book & copy CRUD + Cloudinary upload, student CRUD + profile/status/borrow-access controls, employee creation, library settings, admin force-return & fine waiver.
6. **Admin Lifecycle & Governance:** Academic promotion preview/execute/history, graduated purge dry-run/archive-export/typed-confirm, announcements composer, audit log explorer, analytics dashboard charts.
7. **Verification:** End-to-end role checks (`STUDENT`, `EMPLOYEE`, `ADMIN`), mobile & desktop responsive pass, keyboard navigation & error-state verification (`401`, `403`, `409`, `422`).
