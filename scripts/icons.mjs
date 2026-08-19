/**
 * Generates the app icons into public/.
 *
 * Run with `node scripts/icons.mjs`. Only needs re-running if the mark changes; the
 * generated PNGs are committed, so a normal build and deploy never runs this.
 *
 * The mark is six lines of "text" on ink, one of them in the accent slate blue — the
 * added clause. Written as raw PNG rather than pulled from an image library, because
 * a build dependency for four flat-colour squares is not worth it.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

const INK = [0x1b, 0x19, 0x17];
const PAPER = [0xfa, 0xf8, 0xf4];
const ACCENT = [0x86, 0xaa, 0xbd];

/** Line widths as a fraction of the mark's box, and which one is the accent. */
const LINES = [0.94, 0.81, 0.94, 0.69, 0.89, 0.54];
const ACCENT_LINE = 3;

/* ---------------- PNG encoding ---------------- */

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  // 10-12: compression, filter, interlace — all 0

  // One filter byte (0 = none) per scanline, then RGB triples.
  const raw = Buffer.alloc(size * (1 + size * 3));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 3);
    raw[rowStart] = 0;
    rgb.copy(raw, rowStart + 1, y * size * 3, (y + 1) * size * 3);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------------- the mark ---------------- */

function draw(size, inset) {
  const px = Buffer.alloc(size * size * 3);
  const fill = (x0, y0, x1, y1, [r, g, b]) => {
    const xa = Math.max(0, Math.round(x0));
    const xb = Math.min(size, Math.round(x1));
    const ya = Math.max(0, Math.round(y0));
    const yb = Math.min(size, Math.round(y1));
    for (let y = ya; y < yb; y++) {
      for (let x = xa; x < xb; x++) {
        const i = (y * size + x) * 3;
        px[i] = r;
        px[i + 1] = g;
        px[i + 2] = b;
      }
    }
  };

  fill(0, 0, size, size, INK);

  // `inset` is the fraction of the canvas left as margin on each side. The maskable
  // icon uses a large one so the mark survives being cropped to a circle.
  const box = size * (1 - inset * 2);
  const left = size * inset;
  const lineH = box * 0.098;
  const gap = box * 0.111;
  const totalH = LINES.length * lineH + (LINES.length - 1) * gap;
  let y = (size - totalH) / 2;

  LINES.forEach((w, i) => {
    fill(left, y, left + box * w, y + lineH, i === ACCENT_LINE ? ACCENT : PAPER);
    y += lineH + gap;
  });

  return px;
}

/* ---------------- output ---------------- */

mkdirSync(OUT, { recursive: true });

const files = [
  ['icon-192.png', 192, 0.2],
  ['icon-512.png', 512, 0.2],
  // Maskable icons are cropped to whatever shape the platform likes, so everything
  // that matters has to sit inside the central 80%.
  ['icon-maskable-512.png', 512, 0.28],
  ['apple-touch-icon.png', 180, 0.2],
];

for (const [name, size, inset] of files) {
  writeFileSync(join(OUT, name), encodePNG(size, draw(size, inset)));
  console.log(`${name}  ${size}x${size}`);
}
