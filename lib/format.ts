const DHAKA_TIME_ZONE = "Asia/Dhaka";

export function formatDate(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  return new Intl.DateTimeFormat("en-BD", {
    ...options,
    timeZone: DHAKA_TIME_ZONE,
  }).format(new Date(value));
}

export function formatDateTime(value: string | number | Date): string {
  return formatDate(value, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDueCountdown(dueDate: string | number | Date): string {
  const due = new Date(dueDate).getTime();
  const days = Math.ceil((due - Date.now()) / (24 * 60 * 60 * 1000));
  if (days === 0) return "Due today";
  if (days > 0) return `Due in ${days} ${days === 1 ? "day" : "days"}`;
  const overdue = Math.abs(days);
  return `${overdue} ${overdue === 1 ? "day" : "days"} overdue`;
}

export function formatCurrency(amount: number): string {
  return `৳${new Intl.NumberFormat("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

export function formatAcademicYear(year: number): string {
  const labels = ["1st", "2nd", "3rd", "4th"];
  const label = labels[year - 1];
  return label ? `${label} Year` : `${year}th Year`;
}

export function toIsoString(value: Date): string {
  return value.toISOString();
}
