import qrcode from "qrcode-generator";

/*
 * QR codes are made in the app with qrcode-generator (Kazuhiko Arase, MIT).
 * Nothing is sent anywhere to draw them.
 */
export type QrModules = { n: number; isDark: (row: number, col: number) => boolean };

export function qrModules(text: string): QrModules {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return { n: qr.getModuleCount(), isDark: (r, c) => qr.isDark(r, c) };
}

function qrPath(text: string) {
  const { n, isDark } = qrModules(text);
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  }
  return { n, d };
}

/* The QR code as one SVG path in card teal, with a one-module margin. */
export function QrSvg({ text }: { text: string }) {
  const { n, d } = qrPath(text);
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <path d={d} fill="#004E64" />
    </svg>
  );
}
