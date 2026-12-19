"use client";

import type { CardFront } from "@/lib/card";
import { qrModules } from "./qr";
import { LEAF_PATH, SPARK_BOX, SPARK_PATH } from "./spark";

/*
 * "Make it your lock screen" and "Save home-screen picture": the card front
 * drawn as a phone-sized PNG (1170 × 2532, portrait). Drawn in the browser;
 * nothing is uploaded. The QR sits on a plain white tile so it scans easily.
 */
export const LOCK_W = 1170;
export const LOCK_H = 2532;

const TEXT = "#004e64";
const LIT = "#296a7d";
const DEEP = "#003544";
const ON_DARK = "#f1faf5";
const ON_DARK_MUTED = "#aecacc"; // --on-dark-muted, mixed: 72% #f1faf5 with #004e64
const LEAF = "#7ae582";
const SURFACE = "#fbfefc";

function cssFont(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/* Lines that fit `max` wide, breaking at spaces (a very long word is left whole). */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

type WallpaperOptions = {
  foot: string;
  qrBase: number;
  topRatio: number;
};

async function drawWallpaper(
  front: CardFront,
  qrText: string,
  options: WallpaperOptions,
): Promise<HTMLCanvasElement> {
  const fh = cssFont("--fh", "system-ui, sans-serif");
  const fb = cssFont("--fb", "system-ui, sans-serif");
  const fm = cssFont("--fm", "ui-monospace, monospace");
  await Promise.all([
    document.fonts.load(`800 64px ${fh}`),
    document.fonts.load(`600 52px ${fb}`),
    document.fonts.load(`500 200px ${fm}`),
  ]).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = LOCK_W;
  canvas.height = LOCK_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  /* The logo gradient (--tile, 161deg) with its sheen (--sheen). */
  const a = (161 * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (Math.abs(LOCK_W * dx) + Math.abs(LOCK_H * dy)) / 2;
  const cx = LOCK_W / 2;
  const cy = LOCK_H / 2;
  const tile = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
  tile.addColorStop(0, LIT);
  tile.addColorStop(0.55, TEXT);
  tile.addColorStop(1, DEEP);
  ctx.fillStyle = tile;
  ctx.fillRect(0, 0, LOCK_W, LOCK_H);
  const sheen = ctx.createRadialGradient(LOCK_W * 0.3, LOCK_H * 0.1, 0, LOCK_W * 0.3, LOCK_H * 0.1, LOCK_H * 0.75);
  sheen.addColorStop(0, "rgba(251,254,252,0.2)");
  sheen.addColorStop(1, "rgba(251,254,252,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, LOCK_W, LOCK_H);

  const pad = 96;
  const width = LOCK_W - pad * 2;
  const top = Math.round(LOCK_H * options.topRatio);
  const bottom = LOCK_H - 260;
  const empty = !front.bloodGroup && front.lines.length === 0;
  const bodyLines = empty ? ["Nothing shown yet."] : front.lines;

  /* Shrink the text and QR code together until everything fits between top and bottom. */
  let scale = 1;
  let layout: { size: number; lh: number; wrapped: string[][]; qr: number; total: number } | null = null;
  for (; scale >= 0.6; scale -= 0.05) {
    const size = Math.round(54 * scale);
    const lh = Math.round(size * 1.35);
    ctx.font = `600 ${size}px ${fb}`;
    const wrapped = bodyLines.map((l) => wrap(ctx, l, width));
    const textH = wrapped.reduce((n, w) => n + w.length * lh + Math.round(10 * scale), 0);
    const qr = Math.round(options.qrBase * scale);
    const bg = front.bloodGroup ? Math.round(200 * scale) + 24 : 0;
    const total = 110 + 70 + bg + textH + 64 + qr + 56 + 48;
    layout = { size, lh, wrapped, qr, total };
    if (top + total <= bottom) break;
  }
  if (!layout) throw new Error("no layout");

  let y = top;

  /* Spark and "Emergency card" */
  const icon = 110;
  ctx.save();
  ctx.translate(pad, y);
  ctx.scale(icon / SPARK_BOX.size, icon / SPARK_BOX.size);
  ctx.translate(-SPARK_BOX.x + SPARK_BOX.dx, -SPARK_BOX.y + SPARK_BOX.dy);
  ctx.shadowColor = "rgba(0,53,68,0.7)";
  ctx.shadowOffsetX = 9;
  ctx.shadowOffsetY = 15;
  ctx.shadowBlur = 15;
  ctx.fillStyle = SURFACE;
  ctx.fill(new Path2D(SPARK_PATH));
  ctx.fillStyle = LEAF;
  ctx.fill(new Path2D(LEAF_PATH));
  ctx.restore();
  ctx.fillStyle = ON_DARK;
  ctx.font = `800 64px ${fh}`;
  ctx.textBaseline = "middle";
  ctx.fillText("Emergency card", pad + icon + 30, y + icon / 2);
  y += icon + 70;

  /* Blood group in leaf green (allowed on the dark card only) */
  ctx.textBaseline = "alphabetic";
  if (front.bloodGroup) {
    const bgSize = Math.round(200 * scale);
    ctx.font = `500 ${bgSize}px ${fm}`;
    ctx.fillStyle = LEAF;
    y += Math.round(bgSize * 0.8);
    ctx.fillText(front.bloodGroup, pad - 6, y);
    y += Math.round(bgSize * 0.2) + 24;
  }

  /* Each ticked item */
  ctx.font = `600 ${layout.size}px ${fb}`;
  ctx.fillStyle = empty ? ON_DARK_MUTED : ON_DARK;
  for (const lines of layout.wrapped) {
    for (const l of lines) {
      y += layout.lh;
      ctx.fillText(l, pad, y - Math.round(layout.lh * 0.25));
    }
    y += Math.round(10 * scale);
  }
  y += 64;

  /* QR code on a plain white tile (high contrast, nothing behind it) */
  const qrBox = layout.qr;
  const qx = Math.round((LOCK_W - qrBox) / 2);
  ctx.fillStyle = SURFACE;
  roundRect(ctx, qx, y, qrBox, qrBox, 36);
  ctx.fill();
  const { n, isDark } = qrModules(qrText);
  const inner = qrBox - 56;
  const cell = inner / (n + 2);
  ctx.fillStyle = TEXT;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!isDark(r, c)) continue;
      const x0 = Math.round(qx + 28 + (c + 1) * cell);
      const y0 = Math.round(y + 28 + (r + 1) * cell);
      const x1 = Math.round(qx + 28 + (c + 2) * cell);
      const y1 = Math.round(y + 28 + (r + 2) * cell);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
  y += qrBox + 56;

  /* Small centred line under the code */
  ctx.font = `600 44px ${fb}`;
  ctx.fillStyle = ON_DARK_MUTED;
  ctx.textAlign = "center";
  ctx.fillText(options.foot, LOCK_W / 2, y + 30);
  ctx.textAlign = "left";

  return canvas;
}

export async function drawLockScreen(front: CardFront, qrText: string, foot: string): Promise<HTMLCanvasElement> {
  return drawWallpaper(front, qrText, { foot, qrBase: 560, topRatio: 0.36 });
}

export async function drawHomeScreen(front: CardFront, qrText: string): Promise<HTMLCanvasElement> {
  return drawWallpaper(front, qrText, { foot: "Scan to help me", qrBase: 640, topRatio: 0.3 });
}

async function savePicture(canvas: HTMLCanvasElement, fileName: string): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no image");
  const file = new File([blob], fileName, { type: "image/png" });
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (coarse && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Save the picture: the share sheet on phones that offer it ("Save image"), else a download. */
export async function saveLockScreen(canvas: HTMLCanvasElement, fileName: string): Promise<void> {
  return savePicture(canvas, fileName);
}

export async function saveHomeScreen(canvas: HTMLCanvasElement, fileName: string): Promise<void> {
  return savePicture(canvas, fileName);
}
