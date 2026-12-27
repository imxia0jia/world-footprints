import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "assets", "img", "clouds-equirect.png");

const W = 1024;
const H = 512;
const SCALE = 2.6;
const WARP = 0.55;
const OCTAVES = 5;

function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  h = h ^ (h >> 16);
  return (h >>> 0) / 4294967295;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = smooth(xf), v = smooth(yf), w = smooth(zf);
  const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
  const x00 = c000 + (c100 - c000) * u;
  const x10 = c010 + (c110 - c010) * u;
  const x01 = c001 + (c101 - c001) * u;
  const x11 = c011 + (c111 - c011) * u;
  const y0 = x00 + (x10 - x00) * v;
  const y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}

function fbm(p, scale, oct) {
  let amp = 0.5;
  let freq = scale;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise3(p[0] * freq, p[1] * freq, p[2] * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.0;
  }
  return sum / norm;
}

function gauss(a, c, w) {
  const d = a - c;
  return Math.exp(-(d * d) / (2 * w * w));
}

function bandWeight(latDeg) {
  const a = Math.abs(latDeg);
  let w = 0.22;
  w += 0.78 * gauss(a, 0, 13);
  w += 0.55 * gauss(a, 48, 13);
  w -= 0.42 * gauss(a, 26, 10);
  w += 0.18 * gauss(a, 78, 11);
  if (latDeg <= -32 && latDeg >= -58) w *= 1.1;
  return Math.max(0.12, Math.min(1, w));
}

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

const raw = Buffer.alloc(H * (1 + W * 4));
let ptr = 0;
for (let y = 0; y < H; y++) {
  raw[ptr++] = 0;
  const lat = 90 - (y / H) * 180;
  const latRad = (lat * Math.PI) / 180;
  for (let x = 0; x < W; x++) {
    const lon = (x / W) * 360 - 180;
    const lonRad = (lon * Math.PI) / 180;
    const p = [
      Math.cos(latRad) * Math.cos(lonRad),
      Math.cos(latRad) * Math.sin(lonRad),
      Math.sin(latRad)
    ];
    const q = fbm(p, SCALE * 0.6, OCTAVES);
    const pw = [
      p[0] * SCALE + (q - 0.5) * WARP,
      p[1] * SCALE + (q - 0.5) * WARP,
      p[2] * SCALE + (q - 0.5) * WARP
    ];
    const cover = fbm(pw, 1.0, OCTAVES);
    const v = cover * bandWeight(lat);
    let t = (v - 0.13) / 0.16;
    t = Math.max(0, Math.min(1, t));
    t = t * t * (3 - 2 * t);
    const alpha = Math.round(0.85 * t * 255);
    raw[ptr++] = 255;
    raw[ptr++] = 251;
    raw[ptr++] = 244;
    raw[ptr++] = alpha;
  }
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0))
]);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, png);
console.log("clouds-equirect.png", W + "x" + H, (png.length / 1024).toFixed(1) + "KB");
