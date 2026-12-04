// FIRST NOTE — Badge Presentation Sprint (make.fun)
// Renders the Detail Passport "FIRST NOTE" stamp as a 1024x1024 PNG.
// Pure Node stdlib only: zlib for PNG compression, hand-rolled pixel
// drawing and a small 5x7 bitmap font written from scratch.
// No network, no files read, no secrets, fully deterministic.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];

// ---------------------------------------------------------------------------
// 5x7 bitmap font (7 rows, 5 bits each, bit 4 = leftmost pixel).
// Written by hand for the glyphs this image needs.
// ---------------------------------------------------------------------------
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  "-": [0, 0, 0, 0x1f, 0, 0, 0],
  "\u2014": [0, 0, 0, 0x1f, 0x1f, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  "\u00b7": [0, 0, 0, 0x04, 0, 0, 0],
  "/": [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "#": [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

// ---------------------------------------------------------------------------
// Pixel canvas (RGB, 8 bit per channel) with drawing primitives.
// ---------------------------------------------------------------------------
class Canvas {
  data: Buffer;

  constructor() {
    this.data = Buffer.alloc(W * H * 3, 0);
  }

  set(x: number, y: number, c: RGB): void {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
    const o = (yi * W + xi) * 3;
    this.data[o] = c[0];
    this.data[o + 1] = c[1];
    this.data[o + 2] = c[2];
  }

  blend(x: number, y: number, c: RGB, alpha: number): void {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
    const o = (yi * W + xi) * 3;
    this.data[o] = Math.round(this.data[o] * (1 - alpha) + c[0] * alpha);
    this.data[o + 1] = Math.round(this.data[o + 1] * (1 - alpha) + c[1] * alpha);
    this.data[o + 2] = Math.round(this.data[o + 2] * (1 - alpha) + c[2] * alpha);
  }

  fill(c: RGB): void {
    for (let i = 0; i < W * H; i++) {
      this.data[i * 3] = c[0];
      this.data[i * 3 + 1] = c[1];
      this.data[i * 3 + 2] = c[2];
    }
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(W, Math.round(x + w));
    const y1 = Math.min(H, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const o = (yy * W + xx) * 3;
        this.data[o] = c[0];
        this.data[o + 1] = c[1];
        this.data[o + 2] = c[2];
      }
    }
  }

  hline(x0: number, x1: number, y: number, c: RGB, thick = 1): void {
    for (let t = 0; t < thick; t++) this.rect(x0, y + t, x1 - x0, 1, c);
  }

  vline(x: number, y0: number, y1: number, c: RGB, thick = 1): void {
    for (let t = 0; t < thick; t++) this.rect(x + t, y0, 1, y1 - y0, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  fillCircle(cx: number, cy: number, r: number, c: RGB): void {
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      this.rect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
    }
  }

  // Ring outline of thickness t, drawn as small filled discs along the arc.
  ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
    const steps = Math.ceil(2 * Math.PI * r);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * 2 * Math.PI;
      this.fillCircle(Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)), Math.ceil(t / 2), c);
    }
  }

  fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let dy = -ry; dy <= ry; dy++) {
      const dx = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
      this.rect(cx - dx, cy + dy, dx * 2 + 1, 1, c);
    }
  }

  // Scanline fill for a simple polygon given as [x, y] pairs.
  fillPoly(points: Array<[number, number]>, c: RGB): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        this.rect(Math.ceil(xs[k]), y, Math.floor(xs[k + 1]) - Math.ceil(xs[k]) + 1, 1, c);
      }
    }
  }

  roundRect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
    this.rect(x + r, y, w - 2 * r, h, c);
    this.rect(x, y + r, w, h - 2 * r, c);
    this.fillCircle(x + r, y + r, r, c);
    this.fillCircle(x + w - r - 1, y + r, r, c);
    this.fillCircle(x + r, y + h - r - 1, r, c);
    this.fillCircle(x + w - r - 1, y + h - r - 1, r, c);
  }

  // Draw one glyph of the bitmap font, top-left at (x, y), scaled.
  glyph(ch: string, x: number, y: number, scale: number, c: RGB): void {
    const rows = FONT[ch.toUpperCase()] ?? FONT[" "];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (rows[r] & (1 << (4 - col))) {
          this.rect(x + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
  }

  text(text: string, cx: number, y: number, scale: number, c: RGB): void {
    let x = Math.round(cx - textWidth(text, scale) / 2);
    for (const ch of text) {
      this.glyph(ch, x, y, scale, c);
      x += 6 * scale;
    }
  }

  textLeft(text: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of text) {
      this.glyph(ch, cx, y, scale, c);
      cx += 6 * scale;
    }
  }

  textRight(text: string, x: number, y: number, scale: number, c: RGB): void {
    this.textLeft(text, x - textWidth(text, scale), y, scale, c);
  }
}

// ---------------------------------------------------------------------------
// Minimal PNG encoder: zlib deflate + manual PNG chunks, CRC32 included.
// ---------------------------------------------------------------------------
const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    canvas.data.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
const NAVY: RGB = [13, 27, 46]; // page background
const NAVY_SOFT: RGB = [27, 42, 68]; // deep navy for text on cream
const CREAM: RGB = [248, 242, 228]; // passport card
const CREAM_DEEP: RGB = [251, 246, 232]; // stamp disc
const GOLD: RGB = [201, 162, 39]; // gold accents
const GOLD_DARK: RGB = [138, 109, 27]; // gold text on cream
const MUTED: RGB = [90, 107, 132]; // muted navy text
const INK: RGB = [20, 34, 56]; // near-black navy for the big name

// Draw a single eighth note (quaver): filled head, stem, curved flag.
function drawQuaver(cv: Canvas, hx: number, hy: number, s: number, c: RGB): void {
  cv.fillEllipse(hx, hy, Math.round(15 * s), Math.round(10 * s), c);
  const stemX = hx + Math.round(13 * s);
  cv.rect(stemX, hy - Math.round(52 * s), Math.round(4 * s), Math.round(52 * s), c);
  cv.fillPoly(
    [
      [stemX, hy - Math.round(52 * s)],
      [stemX + Math.round(30 * s), hy - Math.round(44 * s)],
      [stemX + Math.round(22 * s), hy - Math.round(22 * s)],
      [stemX + Math.round(12 * s), hy - Math.round(30 * s)],
    ],
    c,
  );
}

// Faint decorative quaver for the dark margins (alpha-blended).
function drawQuaverFaint(cv: Canvas, hx: number, hy: number, s: number, alpha: number): void {
  const c: RGB = [120, 140, 170];
  const rx = Math.round(15 * s);
  const ry = Math.round(10 * s);
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
    for (let x = hx - dx; x <= hx + dx; x++) cv.blend(x, hy + dy, c, alpha);
  }
  const stemX = hx + Math.round(13 * s);
  for (let y = hy - Math.round(52 * s); y <= hy; y++) {
    for (let t = 0; t < Math.round(4 * s); t++) cv.blend(stemX + t, y, c, alpha);
  }
}

// ---------------------------------------------------------------------------
// Composition: a "Detail Passport" profile screenshot.
// ---------------------------------------------------------------------------
function render(): Canvas {
  const cv = new Canvas();
  cv.fill(NAVY);

  // Faint decorative notes in the dark margins.
  drawQuaverFaint(cv, 34, 940, 1.6, 0.16);
  drawQuaverFaint(cv, 990, 60, 1.4, 0.14);
  drawQuaverFaint(cv, 980, 950, 1.1, 0.12);
  drawQuaverFaint(cv, 30, 120, 1.0, 0.10);

  // Top bar: Soundcheck (left) / SYMPHONY PRELUDE (right).
  cv.textLeft("SOUNDCHECK", 64, 30, 4, CREAM);
  cv.textRight("SYMPHONY PRELUDE", 960, 34, 3, GOLD);
  cv.hline(64, 960, 78, GOLD, 2);

  // Passport card: gold shell behind, cream face on top.
  cv.roundRect(58, 90, 908, 884, 20, GOLD);
  cv.roundRect(64, 96, 896, 872, 16, CREAM);

  // Thin inner frame.
  const fx0 = 84;
  const fx1 = 940;
  cv.hline(fx0, fx1, 112, GOLD, 2);
  cv.hline(fx0, fx1, 952, GOLD, 2);
  cv.vline(fx0, 112, 952, GOLD, 2);
  cv.vline(fx1 - 2, 112, 952, GOLD, 2);

  // Card header: DETAIL PASSPORT + earned chip.
  cv.textLeft("DETAIL PASSPORT", 104, 132, 3, NAVY_SOFT);
  const chipText = "FIRST NOTE \u00b7 EARNED";
  const chipW = textWidth(chipText, 2) + 28;
  const chipX = 920 - chipW;
  cv.roundRect(chipX, 124, chipW, 36, 18, GOLD);
  cv.text(chipText, chipX + chipW / 2, 134, 2, NAVY);
  cv.hline(104, 920, 178, GOLD, 2);

  // ---- The FIRST NOTE stamp (the unmistakable subject) ----
  const sx = 512;
  const sy = 392;
  cv.fillCircle(sx, sy, 152, CREAM_DEEP);
  cv.ring(sx, sy, 158, 7, GOLD);
  cv.ring(sx, sy, 140, 2, NAVY_SOFT);
  // Big quaver inside the stamp.
  drawQuaver(cv, sx - 34, 356, 1.9, INK);
  // Stamp wording, large and centred.
  cv.text("FIRST", sx, 418, 6, INK);
  cv.text("NOTE", sx, 468, 6, INK);
  cv.fillCircle(sx - 84, 496, 4, GOLD);
  cv.fillCircle(sx + 84, 496, 4, GOLD);

  // ---- Identity ----
  cv.text("HANSZY", 512, 600, 9, INK);
  cv.text("PRELUDE PASS No 0042", 512, 682, 4, GOLD_DARK);
  cv.text("AGENT ID \u00b7 HANSZY.AI", 512, 726, 2, MUTED);

  cv.hline(104, 920, 762, GOLD, 2);

  // ---- Personal 8-note melody on a staff ----
  cv.text("PERSONAL MELODY \u00b7 8 NOTES", 512, 786, 3, NAVY_SOFT);
  const staffTop = 830;
  const staffGap = 12;
  for (let i = 0; i < 5; i++) {
    cv.hline(150, 874, staffTop + i * staffGap, NAVY_SOFT, 2);
  }
  // Melody: C - E - G - A - G - E - D - C (C major, up and back down).
  const melody = ["C", "E", "G", "A", "G", "E", "D", "C"];
  const steps = [0, 2, 4, 5, 4, 2, 1, 0];
  const bottomLine = staffTop + 4 * staffGap; // E4 sits on the bottom line
  for (let i = 0; i < 8; i++) {
    const nx = 190 + i * 92;
    const ny = bottomLine - (steps[i] - 2) * 6;
    // Ledger line for the low C below the staff.
    if (steps[i] === 0) cv.hline(nx - 18, nx + 18, ny, NAVY_SOFT, 2);
    cv.fillEllipse(nx, ny, 13, 9, INK);
    cv.vline(nx + 11, ny - 40, ny + 2, INK, 4);
    cv.text(melody[i], nx, 904, 3, NAVY_SOFT);
  }

  // Footer.
  cv.text("SYMPHONY PRELUDE \u00b7 SOUNDCHECK \u00b7 BNB CHAIN", 512, 936, 2, MUTED);

  return cv;
}

function main(): void {
  const png = encodePNG(render());
  const outDir = "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}

main();
