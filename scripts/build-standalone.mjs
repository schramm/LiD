import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

const projectRoot = path.resolve(import.meta.dirname, '..');
const root = path.join(projectRoot, 'source');
const output = path.join(projectRoot, 'dist', 'index.html');
const dist = path.dirname(output);
const release = path.join(projectRoot, 'releases', 'leben-in-deutschland-trainer.html');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const questionSource = fs.readFileSync(path.join(root, 'questions.js'), 'utf8');
const questionData = JSON.parse(questionSource.replace(/^const Q=/, '').replace(/;\s*$/, ''));
for (const question of questionData) {
  if (question.image?.startsWith('./images/')) {
    const imagePath = path.join(root, question.image.slice(2));
    question.image = `data:image/png;base64,${fs.readFileSync(imagePath).toString('base64')}`;
  }
}
const questions = `const Q=${JSON.stringify(questionData)};`;
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8').replace(/^const Q=\[[\s\S]*?\]\.map\(\(x,i\)=>\(\{id:i\+1,de:x\[0\],pt:x\[1\],answers:x\[2\],correct:x\[3\],category:x\[4\]\}\)\);\n/, '');

html = html
  .replace(/\s*<link rel="preconnect"[^>]*>/g, '')
  .replace(/\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '')
  .replace('  <link rel="stylesheet" href="styles.css" />', `  <style>\n${css}\n  </style>`)
  .replace('  <script src="app.js"></script>', `  <script>\n${questions}\n${js}\n  </script>`);

html = html.replace(/"DM Sans",sans-serif/g, 'system-ui,-apple-system,"Segoe UI",sans-serif')
  .replace(/Fraunces,serif/g, 'Georgia,"Times New Roman",serif');

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html);
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify({
  id: './',
  name: 'Leben in Deutschland Trainer Bayern',
  short_name: 'LiD Trainer',
  description: 'Treinador offline para o teste Leben in Deutschland, com as questões da Baviera.',
  lang: 'pt-BR',
  start_url: './',
  scope: './',
  display: 'standalone',
  display_override: ['standalone'],
  background_color: '#f5f2ea',
  theme_color: '#162d53',
  icons: [180, 192, 512].map(size => ({
    src: `icon-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    ...(size === 192 || size === 512 ? { purpose: 'any maskable' } : {})
  }))
}, null, 2));
fs.copyFileSync(path.join(root, 'sw.js'), path.join(dist, 'sw.js'));
for (const size of [180, 192, 512]) {
  fs.writeFileSync(path.join(dist, `icon-${size}.png`), createIconPng(size));
}
fs.mkdirSync(path.dirname(release), { recursive: true });
fs.writeFileSync(release, html);
console.log(output);
console.log(release);
console.log(path.join(dist, 'manifest.webmanifest'));

function createIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const navy = [22, 45, 83, 255];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) setPixel(x, y, navy);
  }

  const x0 = Math.round(size * .2), y0 = Math.round(size * .32);
  const width = Math.round(size * .6), height = Math.round(size * .36);
  const border = Math.max(2, Math.round(size * .018));
  fillRect(x0 - border, y0 - border, width + border * 2, height + border * 2, [255, 255, 255, 255]);
  const stripe = Math.floor(width / 3);
  fillRect(x0, y0, stripe, height, [23, 23, 23, 255]);
  fillRect(x0 + stripe, y0, stripe, height, [213, 43, 49, 255]);
  fillRect(x0 + stripe * 2, y0, width - stripe * 2, height, [246, 199, 70, 255]);

  function setPixel(x, y, color) {
    const offset = (y * size + x) * 4;
    rgba.set(color, offset);
  }

  function fillRect(x, y, width, height, color) {
    for (let row = y; row < y + height; row++) {
      for (let col = x; col < x + width; col++) setPixel(col, row, color);
    }
  }

  const scanlines = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(scanlines, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([signature, pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(scanlines)), pngChunk('IEND', Buffer.alloc(0))]);
}

function pngChunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([length, name, data, checksum]);
}

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
