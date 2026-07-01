export default function PrivacyPage() {
  return (
    <div className="section" style={{ maxWidth: 760 }}>
      <h1 className="page__title" style={{ fontSize: 28, marginBottom: 16 }}>Privacy Policy</h1>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 16 }}>
        We collect the information you provide when you register (name, email, phone number) and use
        it to operate your account, send you account-related notifications, and — for event
        organizers — to verify your application.
      </p>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 16 }}>
        We do not sell your personal information. Information is shared only as needed to operate
        the platform — for example, an event organizer can see the contact details of staff they invite.
      </p>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8 }}>
        You can update your profile information or change your password at any time from your account
        settings.
      </p>
    </div>
  );
}
