// 1200x630 share cards for the homepage and /submit. Rendered at build time with sharp.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { getTools } from './data';

const W = 1200;
const H = 630;
const ROOT = process.cwd();
const HERE = path.dirname(fileURLToPath(import.meta.url));

const firstExisting = (candidates: string[]) => candidates.find((p) => fs.existsSync(p)) ?? candidates[0];
const fontPath = (file: string) => firstExisting([path.join(HERE, 'og-fonts', file), path.join(ROOT, 'src/lib/og-fonts', file)]);
const publicPath = (...parts: string[]) => firstExisting([path.join(ROOT, 'public', ...parts), path.join(ROOT, 'dist', ...parts)]);

const fontB64 = (file: string) => fs.readFileSync(fontPath(file)).toString('base64');
const fonts = () => ({
  display: fontB64('FunnelDisplay-Bold.ttf'),
  sans: fontB64('FunnelSans-Medium.ttf'),
  sansBold: fontB64('FunnelSans-Bold.ttf'),
});

const LOGOS: { slug: string; bg: string; pad: number }[] = [
  { slug: 'chatgpt', bg: '#ffffff', pad: 10 },
  { slug: 'claude', bg: '#d97757', pad: 0 },
  { slug: 'cursor', bg: '#ecece8', pad: 0 },
  { slug: 'perplexity', bg: '#1a1a1a', pad: 11 },
  { slug: 'midjourney', bg: '#ffffff', pad: 8 },
  { slug: 'grok', bg: '#141414', pad: 13 },
  { slug: 'suno', bg: '#161616', pad: 3 },
  { slug: 'heygen', bg: '#161616', pad: 9 },
  { slug: 'canva', bg: '#7d2ae8', pad: 0 },
];

async function roundedTile(slug: string, size: number, bg: string, pad: number) {
  const inner = Math.max(8, size - pad * 2);
  const logo = await sharp(publicPath('logos', `${slug}.png`))
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const rx = Math.round(size * 0.24);
  const base = await sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: logo, left: pad, top: pad }])
    .ensureAlpha()
    .png()
    .toBuffer();
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${rx}" fill="#fff"/></svg>`,
  );
  const rounded = await sharp(base).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const border = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect x="0.75" y="0.75" width="${size - 1.5}" height="${size - 1.5}" rx="${rx - 0.5}" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.5"/></svg>`,
  );
  return sharp(rounded).composite([{ input: border }]).png().toBuffer();
}

async function brandMark(size: number) {
  const icon = await sharp(publicPath('favicon.svg')).resize(size, size).png().toBuffer();
  const border = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect x="0.75" y="0.75" width="${size - 1.5}" height="${size - 1.5}" rx="${Math.round(size * 0.25)}" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.5"/></svg>`,
  );
  return sharp(icon).composite([{ input: border }]).png().toBuffer();
}

function cardSvg(copy: { title: string; titleSize: number; line1: string; line2: string }) {
  const f = fonts();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs>
  <style>
    @font-face { font-family: "TH Display"; src: url("data:font/ttf;base64,${f.display}"); }
    @font-face { font-family: "TH Sans"; src: url("data:font/ttf;base64,${f.sans}"); }
    @font-face { font-family: "TH Sans Bold"; src: url("data:font/ttf;base64,${f.sansBold}"); }
  </style>
  <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
    <circle cx="1.4" cy="1.4" r="1.15" fill="#ffffff" fill-opacity="0.11"/>
  </pattern>
  <radialGradient id="horizonGlow" cx="50%" cy="100%" r="70%">
    <stop offset="0%" stop-color="#ff9a3c" stop-opacity="0.55"/>
    <stop offset="42%" stop-color="#ff7a2f" stop-opacity="0.18"/>
    <stop offset="100%" stop-color="#ff7a2f" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="arcStroke" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#ff7a2f" stop-opacity="0"/>
    <stop offset="18%" stop-color="#ffb15a" stop-opacity="0.95"/>
    <stop offset="50%" stop-color="#ffe0b0" stop-opacity="1"/>
    <stop offset="82%" stop-color="#ffb15a" stop-opacity="0.95"/>
    <stop offset="100%" stop-color="#ff7a2f" stop-opacity="0"/>
  </linearGradient>
  <filter id="arcBlur" x="-20%" y="-80%" width="140%" height="260%">
    <feGaussianBlur stdDeviation="10"/>
  </filter>
  <linearGradient id="fadeBottom" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#050505" stop-opacity="0"/>
    <stop offset="100%" stop-color="#050505" stop-opacity="0.35"/>
  </linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="#050505"/>
<rect width="${W}" height="${H}" fill="url(#dots)"/>
<ellipse cx="600" cy="690" rx="620" ry="210" fill="url(#horizonGlow)"/>
<path d="M -40 548 C 220 455, 980 455, 1240 548" fill="none" stroke="#ff9a3c" stroke-opacity="0.55" stroke-width="18" filter="url(#arcBlur)"/>
<path d="M -40 548 C 220 455, 980 455, 1240 548" fill="none" stroke="url(#arcStroke)" stroke-width="3.5"/>
<rect y="500" width="${W}" height="130" fill="url(#fadeBottom)"/>
<text x="116" y="78" font-family="TH Sans" font-size="22" fill="#c8c8c8" xml:space="preserve">by <tspan font-family="TH Sans Bold" fill="#ffffff">@amanbehumble</tspan></text>
<text x="72" y="214" font-family="TH Display" font-size="${copy.titleSize}" fill="#ffffff">${copy.title}<tspan fill="#00bbff">.</tspan></text>
<text x="72" y="280" font-family="TH Sans" font-size="28" fill="#b0b0b0" xml:space="preserve">${copy.line1}</text>
<text x="72" y="322" font-family="TH Sans" font-size="28" fill="#b0b0b0" xml:space="preserve">${copy.line2}</text>
</svg>`;
}

function pillSvg() {
  const f = fonts();
  const w = 196;
  const h = 52;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><style>@font-face { font-family: "TH Sans Bold"; src: url("data:font/ttf;base64,${f.sansBold}"); }</style></defs>
  <rect width="${w}" height="${h}" rx="26" fill="#00bbff"/>
  <text x="${w / 2}" y="34" text-anchor="middle" font-family="TH Sans Bold" font-size="22" fill="#041018">toolhype.dev</text>
</svg>`);
}

export type ShareKind = 'default' | 'submit';

export async function shareOg(kind: ShareKind) {
  const n = getTools().length;
  const copy =
    kind === 'submit'
      ? {
          title: 'Submit on toolhype',
          titleSize: 78,
          line1: `<tspan font-family="TH Sans Bold" fill="#ffffff">Free review</tspan><tspan fill="#b0b0b0"> &amp; live </tspan><tspan font-family="TH Sans Bold" fill="#ffffff">X Buzz Score</tspan><tspan fill="#b0b0b0"> tracking.</tspan>`,
          line2: `<tspan font-family="TH Sans Bold" fill="#ffffff">List your AI tool.</tspan><tspan fill="#b0b0b0"> No paywall.</tspan>`,
        }
      : {
          title: 'toolhype',
          titleSize: 104,
          line1: `<tspan font-family="TH Sans Bold" fill="#ffffff">${n}+</tspan><tspan fill="#b0b0b0"> AI tools &amp; software, ranked by </tspan><tspan font-family="TH Sans Bold" fill="#ffffff">live X buzz</tspan><tspan fill="#b0b0b0">.</tspan>`,
          line2: `<tspan font-family="TH Sans Bold" fill="#ffffff">Updated daily.</tspan><tspan fill="#b0b0b0"> Submit yours free.</tspan>`,
        };

  const size = 56;
  const gap = 12;
  const startX = 72;
  const y = 468;
  const tiles = [];
  for (let i = 0; i < LOGOS.length; i++) {
    const L = LOGOS[i];
    tiles.push({ input: await roundedTile(L.slug, size, L.bg, L.pad), left: startX + i * (size + gap), top: y });
  }

  return sharp(Buffer.from(cardSvg(copy)))
    .composite([
      { input: await brandMark(34), left: 72, top: 48 },
      ...tiles,
      { input: await sharp(pillSvg()).png().toBuffer(), left: W - 72 - 196, top: 470 },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
}
