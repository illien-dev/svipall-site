/*
 * Raster copies of public/favicon.svg, for the places that do not take an SVG
 * icon: Google's result favicon prefers a square raster at a multiple of
 * 48 px, iOS asks for /apple-touch-icon.png at 180 px, and some crawlers still
 * ask for /favicon.ico before reading the page. Run it after the SVG changes:
 *
 *   node scripts/make-icons.mjs
 */
import fs from 'node:fs';
import sharp from 'sharp';

const svg = fs.readFileSync('public/favicon.svg');
const png = (size) => sharp(svg, { density: 72 * (size / 256) * 4 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

for (const [file, size] of [
  ['public/favicon-48.png', 48],
  ['public/favicon-96.png', 96],
  ['public/favicon-192.png', 192],
  ['public/apple-touch-icon.png', 180],
]) {
  fs.writeFileSync(file, await png(size));
}

/* An .ico that holds PNG images (16, 32 and 48 px): every current browser and
   crawler reads this form. */
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt8(0, e + 2);
  header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
fs.writeFileSync('public/favicon.ico', Buffer.concat([header, ...images]));
console.log('icons: favicon.ico (16, 32, 48), favicon-48/96/192.png, apple-touch-icon.png');
