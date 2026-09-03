import StaffNotificationBell from "@/components/staff-notification-bell";

// Applies to every /staff/** page (login, dashboard, chat, scan) so volunteers/gatekeepers see
// new event-chat notifications even when they haven't opened the chat tab - the bell renders
// nothing pre-login (see StaffNotificationBell's getStaffIdentity() guard).
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StaffNotificationBell />
      {children}
    </>
  );
}
