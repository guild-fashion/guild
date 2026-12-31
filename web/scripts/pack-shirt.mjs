// Packs public/images/sinful-white/shirt.bin into shirt.pack, about 38% smaller and
// identical once unpacked. Run after changing shirt.bin: node scripts/pack-shirt.mjs
// The browser half is unpack() in src/components/sinful/shirt.ts.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const DIR = new URL("../public/images/sinful-white/", import.meta.url);
const STRIDE = 24;
const src = readFileSync(new URL("shirt.bin", DIR));
const verts = src.readUInt32LE(0);
const count = src.readUInt32LE(4);
const out = Buffer.alloc(src.length);
src.copy(out, 0, 0, 8);
let at = 8;

// Each value as its difference from the one before, low bytes first, then high bytes.
const words = (from, step, n) => {
  let last = 0;
  for (let i = 0; i < n; i++) {
    const v = src.readUInt16LE(from + i * step);
    const d = (v - last) & 0xffff;
    last = v;
    const z = ((d << 1) ^ (d & 0x8000 ? 0xffff : 0)) & 0xffff;
    out[at + i] = z & 255;
    out[at + n + i] = z >> 8;
  }
  at += n * 2;
};
for (let f = 0; f < 16; f += 2) words(8 + f, STRIDE, verts);
for (let f = 16; f < STRIDE; f++) {
  let last = 0;
  for (let i = 0; i < verts; i++) {
    const v = src[8 + i * STRIDE + f];
    out[at++] = (v - last) & 255;
    last = v;
  }
}
words(8 + verts * STRIDE, 2, count);
if (at !== src.length) throw new Error(`packed ${at} of ${src.length} bytes`);
const packed = gzipSync(out, { level: 9 });
writeFileSync(new URL("shirt.pack", DIR), packed);
console.log(`${src.length} -> ${packed.length} bytes`);
