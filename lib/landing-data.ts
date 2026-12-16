// Copy and sample data for the landing page.

export type Pack = { country: string; kind: string; number: string };

export const PACKS: Pack[] = [
  { country: "Nigeria", kind: "Emergency", number: "112" },
  { country: "United States", kind: "Emergency", number: "911" },
  { country: "United Kingdom", kind: "Emergency", number: "999" },
  { country: "Australia", kind: "Emergency", number: "000" },
  { country: "India", kind: "Emergency", number: "112" },
  { country: "South Africa", kind: "Ambulance", number: "10177" },
  { country: "France", kind: "Medical", number: "15" },
  { country: "Italy", kind: "Emergency", number: "112" },
];

export type OrbitNode = { name: string; blurb: string; emergency?: boolean };

export const ORBIT_NODES: OrbitNode[] = [
  { name: "Record", blurb: "who you are, medically. Built in two minutes, and it grows over time." },
  { name: "Daily", blurb: "what you do each day. One sentence logs it." },
  { name: "Emergency", blurb: "first aid step by step, built on your own record.", emergency: true },
  { name: "Response team", blurb: "an alert with your location and status, instead of silence." },
  { name: "Your doctor", blurb: "the summary you choose to send." },
  { name: "Responder", blurb: "who you are, what is normal for you, and what has happened so far." },
  { name: "Bystander", blurb: "big-button first aid and the right number to call, with no app." },
  { name: "Emergency card", blurb: "it works when your phone is locked, broken or lost." },
];

export const PROMISES: { title: string; body: string }[] = [
  { title: "Your health data never goes to Google.", body: "Google gives Pronoia only your name, email and photo." },
  {
    title: "A stranger sees only what you chose.",
    body: "The full record opens only for a verified responder, and every view is logged.",
  },
  { title: "Nothing leaves without you.", body: "Your record is sent only when you send it, as a link that expires." },
  {
    title: "Fixed rules decide, not a model.",
    body: "What a person in danger is told comes from rules a clinician can read.",
  },
  {
    title: "Help never asks for a code.",
    body: "The red button, first aid, local numbers and the card always open, even on a locked phone.",
  },
  {
    title: "The call-taker comes first.",
    body: "Pronoia goes quiet during the call, then picks up at the same step.",
  },
];

export const QUICK_LOG = "ran 5 km in 28 minutes, rice and chicken for lunch, slept six hours";
