// Draws Luwes.icns from ../../icon.svg: node make-icon.mjs
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const svg = readFileSync(new URL('../../icon.svg', import.meta.url), 'utf8');
const dir = `${mkdtempSync(`${tmpdir()}/luwes-`)}/Luwes.iconset`;
execFileSync('mkdir', [dir]);
const browser = await chromium.launch({ channel: 'chrome' });
for (const size of [16, 32, 128, 256, 512]) for (const scale of [1, 2]) {
  const px = size * scale;
  const page = await browser.newPage({ viewport: { width: px, height: px } });
  // macOS icons keep a margin of about 10 percent around the shape.
  await page.setContent(`<style>*{margin:0}svg{position:absolute;inset:9.8%;width:80.4%;height:80.4%}</style>${svg}`);
  await page.screenshot({ path: `${dir}/icon_${size}x${size}${scale === 2 ? '@2x' : ''}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
execFileSync('iconutil', ['-c', 'icns', dir, '-o', new URL('Luwes.icns', import.meta.url).pathname]);
