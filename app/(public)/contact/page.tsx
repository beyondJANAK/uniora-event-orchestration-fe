import Icon from "@/components/icon";

export default function ContactPage() {
  return (
    <div className="section" style={{ maxWidth: 760 }}>
      <h1 className="page__title" style={{ fontSize: 28, marginBottom: 16 }}>Contact Us</h1>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 24 }}>
        Have a question about an event, your account, or organizing on Uniora? We&apos;d love to hear from you.
      </p>
      <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="mail" size={18} />
          <span>support@uniora.example</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="map-pin" size={18} />
          <span>Kathmandu, Nepal</span>
        </div>
      </div>
    </div>
  );
}
