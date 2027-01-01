import { NotificationInbox } from "@/components/notifications/notification-inbox";

export default function StudentNotificationsPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Notifications</h1>
      <NotificationInbox />
    </div>
  );
}
