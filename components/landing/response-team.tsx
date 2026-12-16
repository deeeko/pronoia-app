const ROWS: { label: string; value: string; code?: boolean; dire?: boolean }[] = [
  { label: "Emergency started", value: "Dire", dire: true },
  { label: "Local number", value: "Called" },
  { label: "Live location", value: "Shared" },
  { label: "Code for the paramedic", value: "482 913", code: true },
];

/** The response team alert: what your people receive. A sample, and it stays still. */
export function ResponseTeam() {
  return (
    <section className="team" id="team" aria-labelledby="tH">
      <div className="wrap tgrid">
        <div>
          <h2 className="h-title" id="tH" data-reveal>
            Your people know, right away.
          </h2>
          <p className="lead" data-reveal data-d="1">
            When it is urgent or dire, your response team gets an alert with your live location and
            how you are. It also carries the code the paramedic needs, and nothing else from your
            record.
          </p>
        </div>
        <div className="tview" data-reveal data-d="1" aria-hidden="true">
          <div className="thead">
            <b>Emergency alert</b>
            <span className="tag red">Dire</span>
          </div>
          <div className="tmap">
            <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
              <rect width="400" height="200" fill="#F1FAF5" />
              <rect width="400" height="200" fill="#25A18E" fillOpacity=".16" />
              <path
                d="M0 132 H400 M110 0 V200 M290 0 V200 M0 46 L400 88"
                stroke="#FBFEFC"
                strokeWidth="12"
              />
              <path
                className="route"
                pathLength={1}
                d="M96 146 C150 140 200 104 236 86 S 284 60 302 54"
                fill="none"
                stroke="#004E64"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="96" cy="146" r="18" fill="#E3170A" fillOpacity=".16" />
              <circle cx="96" cy="146" r="8" fill="#E3170A" />
              <rect x="290" y="40" width="26" height="26" rx="6" fill="#004E64" />
              <path
                d="M303 46 V60 M296 53 H310"
                stroke="#FBFEFC"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          {ROWS.map((row, i) => (
            <div
              key={row.label}
              className={`trow${row.code ? " code" : ""}`}
              style={{ ["--t" as string]: i }}
            >
              <span>{row.label}</span>
              <b className={row.dire ? "dire" : undefined}>{row.value}</b>
            </div>
          ))}
          <p className="tnote">Sample alert</p>
        </div>
      </div>
    </section>
  );
}
