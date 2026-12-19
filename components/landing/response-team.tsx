const ROWS: { label: string; value: string }[] = [
  { label: "Ada, sister", value: "Confirmed" },
  { label: "Blood group", value: "O+" },
  { label: "Allergies", value: "Penicillin" },
  { label: "Full record", value: "Private" },
];

/** The response team: what a confirmed contact can open. A sample, and it stays still. */
export function ResponseTeam() {
  return (
    <section className="team" id="team" aria-labelledby="tH">
      <div className="wrap tgrid">
        <div>
          <h2 className="h-title" id="tH" data-reveal>
            The people you trust, ready.
          </h2>
          <p className="lead" data-reveal data-d="1">
            Invite your response team with a link. Once they confirm, they can open the card details
            you chose to share, and nothing else from your record.
          </p>
        </div>
        <div className="tview" data-reveal data-d="1" aria-hidden="true">
          <div className="thead">
            <b>What your team sees</b>
            <span className="tag">Shared</span>
          </div>
          {ROWS.map((row, i) => (
            <div
              key={row.label}
              className="trow"
              style={{ ["--t" as string]: i }}
            >
              <span>{row.label}</span>
              <b>{row.value}</b>
            </div>
          ))}
          <p className="tnote">Sample</p>
        </div>
      </div>
    </section>
  );
}
