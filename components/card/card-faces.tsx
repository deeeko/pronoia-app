import { CARD_BACK_ROWS, type CardFront } from "@/lib/card";
import { QrSvg } from "./qr";
import { Spark } from "./spark";

/*
 * The two faces of the emergency card, in the logo gradient (styles in
 * globals.css: .wallet, .flip, .face, .ctop, .cbody, .ess, .qr, .cfoot).
 * The blood group is the one place leaf green is used as text (PHASE-B-DECISIONS 7).
 */
export function CardFrontFace({
  front,
  qrText,
  foot,
  hidden,
}: {
  front: CardFront;
  qrText: string;
  foot: string;
  hidden?: boolean;
}) {
  const empty = !front.bloodGroup && front.lines.length === 0;
  return (
    <div className="face front" aria-hidden={hidden || undefined}>
      <div className="ctop">
        <Spark />
        <b>Emergency card</b>
      </div>
      <div className="cbody">
        <div className="ess">
          {front.bloodGroup ? (
            <b className="num">
              <span className="sr-only">Blood group </span>
              {front.bloodGroup}
            </b>
          ) : null}
          {front.lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
          {empty ? <span className="none">Nothing shown yet. Tick what helps a stranger help you.</span> : null}
        </div>
        <div className="qr" aria-hidden="true">
          <QrSvg text={qrText} />
        </div>
      </div>
      <div className="cfoot">{foot}</div>
    </div>
  );
}

export function CardBackFace({ hidden }: { hidden?: boolean }) {
  return (
    <div className="face backf" aria-hidden={hidden || undefined}>
      <h3>For the paramedic at this emergency</h3>
      <ul>
        {CARD_BACK_ROWS.map(([label, value]) => (
          <li key={label}>
            <span>{label}</span>
            <b>{value}</b>
          </li>
        ))}
      </ul>
      <div className="cfoot">No code is ever printed on the card.</div>
    </div>
  );
}
