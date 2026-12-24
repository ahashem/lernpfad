/**
 * Makes every icon file of the app from the drawings in logo/:
 *
 *   npm run icons
 */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const LOGO = new URL('../logo/', import.meta.url);
const OUT = new URL('../public/', import.meta.url);
const PNGS = [
  // iPhones and maskable icons cut their own corners, so these two get the square drawing.
  ['apple-touch-icon.png', 'icon-full-bleed.svg', 180],
  ['icon-maskable-512.png', 'icon-full-bleed.svg', 512],
  ['icon-192.png', 'icon-rounded.svg', 192],
  ['icon-512.png', 'icon-rounded.svg', 512],
  ['icon-monochrome-512.png', 'icon-monochrome.svg', 512],
] as const;

copyFileSync(new URL('favicon.svg', LOGO), new URL('icon.svg', OUT));

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
for (const [file, drawing, size] of PNGS) {
  const svg = readFileSync(new URL(drawing, LOGO), 'base64');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0"><img src="data:image/svg+xml;base64,${svg}" width="${size}" height="${size}">`,
  );
  writeFileSync(new URL(file, OUT), await page.screenshot({ omitBackground: true }));
}
await browser.close();
