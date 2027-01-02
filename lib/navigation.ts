export type PortalRole = "STUDENT" | "EMPLOYEE" | "ADMIN";

export interface NavigationItem {
  label: string;
  href: string;
  icon: string;
}

const studentNavigation: NavigationItem[] = [
  { label: "Overview", href: "/student", icon: "layout-dashboard" },
  { label: "Books", href: "/student/catalog", icon: "book-open" },
  { label: "Requests", href: "/student/requests", icon: "clipboard-list" },
  { label: "Loans", href: "/student/loans", icon: "book-marked" },
  { label: "Fines", href: "/student/fines", icon: "badge-dollar-sign" },
  { label: "Notifications", href: "/student/notifications", icon: "bell" },
];

const employeeNavigation: NavigationItem[] = [
  { label: "Overview", href: "/employee", icon: "layout-dashboard" },
  { label: "Requests", href: "/employee/requests", icon: "clipboard-list" },
  { label: "Loans", href: "/employee/loans", icon: "book-marked" },
  { label: "Returns", href: "/employee/returns", icon: "book-check" },
  { label: "Fines", href: "/employee/fines", icon: "badge-dollar-sign" },
  { label: "Notifications", href: "/employee/notifications", icon: "bell" },
];

const adminNavigation: NavigationItem[] = [
  { label: "Dashboard", href: "/admin", icon: "layout-dashboard" },
  { label: "Books", href: "/admin/books", icon: "book-open" },
  { label: "Employees", href: "/admin/employees", icon: "users" },
  { label: "Students", href: "/admin/students", icon: "graduation-cap" },
  { label: "Requests", href: "/admin/requests", icon: "clipboard-list" },
  { label: "Loans", href: "/admin/loans", icon: "book-marked" },
  { label: "Fines", href: "/admin/fines", icon: "badge-dollar-sign" },
  { label: "Analytics", href: "/admin/analytics", icon: "chart-no-axes-combined" },
  { label: "Settings", href: "/admin/settings", icon: "settings" },
];

export const navigationByRole: Record<PortalRole, NavigationItem[]> = {
  STUDENT: studentNavigation,
  EMPLOYEE: employeeNavigation,
  ADMIN: adminNavigation,
};

export function getNavigation(role: PortalRole): NavigationItem[] {
  return navigationByRole[role];
}
