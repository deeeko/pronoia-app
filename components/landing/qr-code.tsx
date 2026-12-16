import qrcode from "qrcode-generator";

const SAMPLE_CARD_TEXT =
  "Pronoia sample card, not a real record. O+. Penicillin allergy. Takes a blood thinner.";

function buildQr(text: string) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    }
  }
  return { n, d };
}

let cached: { n: number; d: string } | null = null;

export function sampleQr() {
  if (!cached) cached = buildQr(SAMPLE_CARD_TEXT);
  return cached;
}

/** The sample card's QR code, drawn as one SVG path. */
export function QrCode() {
  const { n, d } = sampleQr();
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} shapeRendering="crispEdges" aria-hidden="true">
      <path d={d} fill="#004E64" />
    </svg>
  );
}
