import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const svg = await readFile('public/mark.svg');
const logo = await loadImage(svg);
function render(w, h, inset = 0, background = null) {
  const canvas = createCanvas(w, h), ctx = canvas.getContext('2d');
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, w, h); }
  const size = Math.round(Math.min(w, h) * (1 - inset * 2));
  ctx.drawImage(logo, (w - size) / 2, (h - size) / 2, size, size);
  return canvas.toBuffer('image/png');
}
await mkdir('build-assets', { recursive: true });
await mkdir('public/icons', { recursive: true });
await writeFile('public/icons/icon-512.png', render(512, 512));
const icoSizes = [16, 32, 48, 256], icoImages = icoSizes.map(n => render(n, n));
const icoHead = Buffer.alloc(6 + 16 * icoSizes.length);
icoHead.writeUInt16LE(1, 2); icoHead.writeUInt16LE(icoSizes.length, 4);
let offset = icoHead.length;
icoSizes.forEach((size, i) => {
  const p = 6 + 16 * i;
  icoHead[p] = size % 256; icoHead[p + 1] = size % 256;
  icoHead.writeUInt16LE(1, p + 4); icoHead.writeUInt16LE(32, p + 6);
  icoHead.writeUInt32LE(icoImages[i].length, p + 8); icoHead.writeUInt32LE(offset, p + 12);
  offset += icoImages[i].length;
});
await writeFile('build-assets/icon.ico', Buffer.concat([icoHead, ...icoImages]));
const macTypes = [['icp4',16],['icp5',32],['ic07',128],['ic08',256],['ic09',512],['ic10',1024]];
const chunks = macTypes.map(([type, size]) => {
  const png = render(size, size), head = Buffer.alloc(8);
  head.write(type); head.writeUInt32BE(png.length + 8, 4);
  return Buffer.concat([head, png]);
});
const macHead = Buffer.alloc(8);
macHead.write('icns'); macHead.writeUInt32BE(8 + chunks.reduce((n, c) => n + c.length, 0), 4);
await writeFile('build-assets/icon.icns', Buffer.concat([macHead, ...chunks]));

const res = 'android/app/src/main/res';
const densities = { mdpi: [48,108], hdpi: [72,162], xhdpi: [96,216], xxhdpi: [144,324], xxxhdpi: [192,432] };
for (const [density, [normal, foreground]] of Object.entries(densities)) {
  const dir = path.join(res, 'mipmap-' + density);
  for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) await writeFile(path.join(dir, name), render(normal, normal));
  await writeFile(path.join(dir, 'ic_launcher_foreground.png'), render(foreground, foreground, .18));
}
for (const dir of await readdir(res)) {
  if (!dir.startsWith('drawable')) continue;
  const splash = path.join(res, dir, 'splash.png');
  try {
    const image = await loadImage(await readFile(splash));
    await writeFile(splash, render(image.width, image.height, .38, '#172333'));
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
