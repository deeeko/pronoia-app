import * as React from "react";
import { Ban, Eye, Lock } from "lucide-react";

/* The consent words (DESIGN-SCREENS 2.1), shared by the /consent page. */
type Group = { title: string; icon: React.ReactNode; items: string[]; leaf?: boolean };

const GROUPS: Group[] = [
  {
    title: "What is stored",
    icon: <Lock aria-hidden="true" className="size-6" />,
    items: [
      "Your name, email and photo from Google, or a photo you choose, kept apart from your health data.",
      "The record you build: who you are, your body, your emergency essentials.",
      "What you log each day, and any emergencies.",
    ],
  },
  {
    title: "Who can see it",
    icon: <Eye aria-hidden="true" className="size-6" />,
    items: [
      "Only you.",
      "A stranger who scans your card sees only what you choose.",
      "The full record opens only with a code made during an emergency.",
    ],
  },
  {
    title: "What never happens",
    icon: <Ban aria-hidden="true" className="size-6" />,
    leaf: true,
    items: ["No ads, and your data is never sold.", "No health data is ever sent to Google."],
  },
];

function ConsentCard({ group }: { group: Group }) {
  return (
    <section className="grid grid-cols-[48px_minmax(0,1fr)] items-start gap-3.5 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <span
        aria-hidden="true"
        className={`flex size-12 items-center justify-center rounded-[var(--r-btn)] text-[var(--primary)] ${
          group.leaf ? "bg-[var(--leaf-tint)]" : "bg-[var(--sea-tint)]"
        }`}
      >
        {group.icon}
      </span>
      <div className="min-w-0">
        <h2 className="mb-1.5 text-[length:var(--t-card)]">{group.title}</h2>
        <ul className="grid gap-1.5">
          {group.items.map((item) => (
            <li key={item} className="relative pl-4 leading-[1.45]">
              <span
                aria-hidden="true"
                className="absolute top-[0.62em] left-0 size-[7px] rounded-[2px] bg-[var(--health)]"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ConsentContent() {
  return (
    <>
      <h1 className="text-[length:var(--t-title)]">Before you start</h1>
      <p className="mt-2.5 text-[var(--muted-foreground)]">
        Your record is yours. Here is what Pronoia keeps, who can see it, and what never happens.
      </p>

      <div className="mt-6 grid gap-3.5">
        {GROUPS.map((group) => (
          <ConsentCard key={group.title} group={group} />
        ))}
      </div>

      <div className="mt-6 grid justify-items-start gap-1">
        <a className="legal-link text-[var(--primary)]" href="/privacy">
          Read the full privacy policy
        </a>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          You can download or delete everything at any time.
        </p>
      </div>
    </>
  );
}
