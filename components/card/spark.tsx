/*
 * The spark and leaf from the brand symbol (#spk in brand-defs), inlined so the
 * card draws the same on screen, in print and on the lock-screen picture.
 * Paths are in the symbol's 250 180 600 600 box, shifted by (-16, 16.6).
 */
export const SPARK_PATH =
  "M454.9 290.5 A62 62 0 0 1 569.1 290.5 L609.5 385.8 A54 54 0 0 0 638.2 414.5 L733.5 454.9 A62 62 0 0 1 733.5 569.1 L638.2 609.5 A54 54 0 0 0 609.5 638.2 L569.1 733.5 A62 62 0 0 1 454.9 733.5 L414.5 638.2 A54 54 0 0 0 385.8 609.5 L290.5 569.1 A62 62 0 0 1 290.5 454.9 L385.8 414.5 A54 54 0 0 0 414.5 385.8 Z";
export const LEAF_PATH = "M591.2 432.8 C558.6 315.4 636.5 206.6 803.3 220.7 C805.9 350.5 697.3 437 591.2 432.8 Z";
export const SPARK_BOX = { x: 250, y: 180, size: 600, dx: -16, dy: 16.6 };

export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="250 180 600 600" aria-hidden="true" focusable="false" className={className}>
      <g transform="translate(-16 16.6)">
        <path fill="#FBFEFC" d={SPARK_PATH} />
        <path fill="#7AE582" d={LEAF_PATH} />
      </g>
    </svg>
  );
}
