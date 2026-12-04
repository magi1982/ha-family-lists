// Renders the brand images from icon.svg (run: node tools/render.mjs). Needs Playwright.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const svg = fs.readFileSync(new URL('./icon.svg', import.meta.url), 'utf8');
const out = new URL('../custom_components/family_lists/brand/', import.meta.url).pathname;
const b = await chromium.launch();
async function shot(html, w, h, file) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
  await p.screenshot({ path: out + file, omitBackground: true }); await p.close();
}
const logo = (s, color) => `<div style="display:flex;align-items:center;gap:${12 * s}px;width:${289 * s}px;height:${128 * s}px;font:800 ${34 * s}px/1.05 Inter,'DejaVu Sans',sans-serif;color:${color}">
  <div style="width:${128 * s}px;height:${128 * s}px;flex:none">${svg.replace('<svg ', `<svg width="${128 * s}" height="${128 * s}" `)}</div><div>Family<br>Lists</div></div>`;
for (const s of [1, 2]) {
  await shot(svg.replace('<svg ', `<svg width="${256 * s}" height="${256 * s}" `), 256 * s, 256 * s, s === 1 ? 'icon.png' : 'icon@2x.png');
  await shot(logo(s, '#1e88e5'), 289 * s, 128 * s, s === 1 ? 'logo.png' : 'logo@2x.png');
  await shot(logo(s, '#4fc3f7'), 289 * s, 128 * s, s === 1 ? 'dark_logo.png' : 'dark_logo@2x.png');
}
await b.close();
