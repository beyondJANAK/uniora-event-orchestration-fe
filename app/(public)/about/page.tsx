export default function AboutPage() {
  return (
    <div className="section" style={{ maxWidth: 760 }}>
      <h1 className="page__title" style={{ fontSize: 28, marginBottom: 16 }}>About Uniora</h1>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 16 }}>
        Uniora is an event orchestration platform that helps organizers create and manage events
        of every size, and helps people discover events worth attending — concerts, conferences,
        workshops, community meetups, and more.
      </p>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: 16 }}>
        We built Uniora around three principles: events should be easy to find, easy to manage,
        and easy to run on the day. Organizers get tools for venues, ticketing, schedules, and
        staffing; attendees get a simple way to browse and discover what&apos;s happening near them.
      </p>
      <p style={{ color: "var(--text-secondary)", lineHeight: 1.8 }}>
        Uniora is under active development — booking and online ticket purchase are launching soon.
      </p>
    </div>
  );
}
