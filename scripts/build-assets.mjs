#!/usr/bin/env node
/**
 * Asset & Photo Embed Helper for Monir Hossen's Self-Contained 3D Portfolio.
 *
 * Usage:
 *   1) Embed pre-compressed project screenshots from scratch JSON into index.html:
 *      node scripts/build-assets.mjs --assets <path-to-compressed_assets.json>
 *
 *   2) Swap your real headshot photo onto the 3D ID badge (preserves exact colors, zero filters):
 *      node scripts/build-assets.mjs --photo "C:\path\to\your-headshot.jpg"
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.resolve(__dirname, '..', 'index.html');

const args = process.argv.slice(2);
const assetsIdx = args.indexOf('--assets');
const photoIdx = args.indexOf('--photo');

if (!fs.existsSync(htmlPath)) {
  console.error('index.html not found at:', htmlPath);
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');

if (assetsIdx !== -1 && args[assetsIdx + 1]) {
  const jsonPath = path.resolve(args[assetsIdx + 1]);
  const raw = fs.readFileSync(jsonPath, 'utf8').replace(/^\uFEFF/, '');
  const assets = JSON.parse(raw);
  const block = `/* EMBEDDED_ASSETS_START */\nconst EMBEDDED_ASSETS = ${JSON.stringify(assets)};\n/* EMBEDDED_ASSETS_END */`;
  const re = /\/\* EMBEDDED_ASSETS_START \*\/[\s\S]*?\/\* EMBEDDED_ASSETS_END \*\//;
  if (!re.test(html)) {
    console.error('Could not find EMBEDDED_ASSETS markers in index.html');
    process.exit(1);
  }
  html = html.replace(re, block);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log(`Embedded ${Object.keys(assets).length} compressed project visuals into index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB total).`);
}

if (photoIdx !== -1 && args[photoIdx + 1]) {
  const photoPath = path.resolve(args[photoIdx + 1]);
  if (!fs.existsSync(photoPath)) {
    console.error('Photo file not found:', photoPath);
    process.exit(1);
  }
  const ext = path.extname(photoPath).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const dataUri = `data:${mime};base64,${fs.readFileSync(photoPath).toString('base64')}`;
  const re = /\/\* BADGE_PHOTO_START \*\/[\s\S]*?\/\* BADGE_PHOTO_END \*\//;
  if (!re.test(html)) {
    console.error('Could not find BADGE_PHOTO markers in index.html');
    process.exit(1);
  }
  html = html.replace(
    re,
    `/* BADGE_PHOTO_START */\nconst BADGE_PHOTO_DATA_URI = ${JSON.stringify(dataUri)};\n/* BADGE_PHOTO_END */`
  );
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log(`Embedded badge photo from ${photoPath} into index.html.`);
}

if (assetsIdx === -1 && photoIdx === -1) {
  console.log('Usage:\n  node scripts/build-assets.mjs --assets <compressed_assets.json>\n  node scripts/build-assets.mjs --photo <path-to-headshot.jpg>');
}
