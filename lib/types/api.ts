import type {
  BookCopyStatus,
  FineStatus,
  LoanStatus,
  RequestStatus,
  StudentStatus,
} from "@/app/generated/prisma/enums";

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  status: "ACTIVE" | "SUSPENDED";
  banned: boolean;
  createdAt: string;
}

export interface BookListItem {
  id: string;
  title: string;
  author: string;
  isbn?: string | null;
  publisher?: string | null;
  category?: string | null;
  coverImage?: string | null;
  allowedYears: number[];
  copies: Array<{ status: BookCopyStatus }>;
}

export interface BookDetail extends BookListItem {
  edition?: string | null;
  description?: string | null;
  copies: Array<{
    id: string;
    accessionNo: string;
    barcode?: string | null;
    condition: string;
    status: BookCopyStatus;
  }>;
}

export interface BorrowRequestItem {
  id: string;
  status: RequestStatus;
  requestedAt: string;
  book: BookListItem;
}

export interface LoanItem {
  id: string;
  status: LoanStatus;
  issueDate: string;
  dueDate: string;
  returnedAt?: string | null;
  bookCopy: { accessionNo: string; book: BookListItem };
}

export interface FineItem {
  id: string;
  amount: number;
  status: FineStatus;
  reason: string;
  createdAt: string;
}

export interface StudentListItem {
  id: string;
  roll: string;
  session: string;
  academicYear: number;
  status: StudentStatus;
  user: UserSummary;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt?: string | null;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  metadata?: unknown;
  createdAt: string;
}

export interface LibrarySettingsDTO {
  loanDays: number;
  maxActiveLoans: number;
  dailyFineAmount: number;
  reminderDaysBeforeDue: number;
}

export interface DashboardMetric {
  label: string;
  value: number;
}

export interface DashboardAnalyticsDTO {
  metrics: DashboardMetric[];
  series?: Array<{ label: string; value: number }>;
}
