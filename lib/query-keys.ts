type PaginationFilters = {
  page?: number;
  limit?: number;
};

export const queryKeys = {
  all: ["library"] as const,
  auth: {
    session: ["library", "auth", "session"] as const,
  },
  books: {
    all: ["library", "books"] as const,
    lists: ["library", "books", "list"] as const,
    list: (filters: PaginationFilters & Record<string, unknown>) =>
      ["library", "books", "list", filters] as const,
    details: ["library", "books", "detail"] as const,
    detail: (id: string) => ["library", "books", "detail", id] as const,
  },
  requests: {
    all: ["library", "requests"] as const,
    lists: ["library", "requests", "list"] as const,
    list: (filters: PaginationFilters & Record<string, unknown>) =>
      ["library", "requests", "list", filters] as const,
  },
  loans: {
    all: ["library", "loans"] as const,
    lists: ["library", "loans", "list"] as const,
    list: (filters: PaginationFilters & Record<string, unknown>) =>
      ["library", "loans", "list", filters] as const,
  },
  fines: {
    all: ["library", "fines"] as const,
    lists: ["library", "fines", "list"] as const,
    list: (filters: PaginationFilters & Record<string, unknown>) =>
      ["library", "fines", "list", filters] as const,
  },
  notifications: {
    all: ["library", "notifications"] as const,
    mine: ["library", "notifications", "mine"] as const,
    unread: ["library", "notifications", "mine", "unread"] as const,
    list: (page: number, limit: number) =>
      ["library", "notifications", "mine", "list", page, limit] as const,
  },
  students: {
    all: ["library", "students"] as const,
    lists: ["library", "students", "list"] as const,
    list: (filters: PaginationFilters & Record<string, unknown>) =>
      ["library", "students", "list", filters] as const,
  },
  analytics: {
    all: ["library", "analytics"] as const,
  },
  audit: {
    all: ["library", "audit"] as const,
    list: (filters: PaginationFilters & Record<string, unknown>) =>
      ["library", "audit", "list", filters] as const,
  },
  announcements: {
    all: ["library", "announcements"] as const,
  },
  promotions: {
    all: ["library", "promotions"] as const,
  },
  graduated: {
    all: ["library", "graduated"] as const,
  },
};
