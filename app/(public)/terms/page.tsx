export default function TermsPage() {
  return (
    <div className="section" style={{ maxWidth: 760 }}>
      <h1 className="page__title" style={{ fontSize: 28, marginBottom: 16 }}>Terms and Conditions</h1>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 16 }}>
        By using Uniora, you agree to use the platform responsibly and in accordance with applicable
        laws. Event organizers are responsible for the accuracy of the events they publish, including
        dates, venues, pricing, and policies.
      </p>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 16 }}>
        Ticket purchase and booking functionality is not yet available on Uniora. Once launched,
        ticket sale and refund terms will be governed by each event&apos;s own cancellation policy,
        shown on its event page.
      </p>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8 }}>
        These terms may be updated from time to time as the platform evolves.
      </p>
    </div>
  );
}
