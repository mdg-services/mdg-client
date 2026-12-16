#!/usr/bin/env node
/**
 * Pictures of the payment flow: `node scripts/payflowShots.mjs <out-dir>`. Builds the fixed-data
 * page (scripts/payflow), opens each step in a phone-sized browser and saves a PNG of it.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.payflow-build');
const dest = path.resolve(process.argv[2] ?? 'payflow-shots');

// [file name, step, extra query]
const STEPS = [
  ['01-setup-billing-details', 'billing', ''],
  ['02-bill-card-in-chat', 'billed', ''],
  ['03-bill-strip-5-days-left', 'days', ''],
  ['04-bill-strip-after-send-my-bill', 'days', '&press=1'],
  ['05-bill-strip-last-day', 'lastday', ''],
  ['06-bill-strip-due-day-passed', 'overdue', ''],
  ['07-bill-strip-second-month', 'month2', ''],
  ['08-services-paused-owner', 'paused', ''],
  ['09-services-paused-after-send-my-bill', 'paused', '&press=1'],
  ['10-services-paused-manager', 'paused-manager', ''],
  ['11-popup-services-paused', 'modal-paused', ''],
  ['12-popup-after-get-bill-on-whatsapp', 'modal-paused', '&press=1'],
  ['13-popup-3-day-warning', 'modal-notice', ''],
  ['14-chat-services-paused', 'chat-paused', ''],
  ['15-chat-3-day-warning', 'chat-notice', ''],
];
const LANGS = (process.argv[3] ?? 'en,hi').split(',');

async function loadPlaywright() {
  for (const spec of ['playwright', pathToFileURL(path.join(ROOT, '..', 'node_modules', 'playwright', 'index.mjs')).href]) {
    try { return await import(spec); } catch { /* next */ }
  }
  throw new Error('Playwright not found');
}

function serve(dir) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const target = fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(dir, 'index.html');
    res.writeHead(200, { 'content-type': types[path.extname(target)] ?? 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

execFileSync(path.join(ROOT, '..', 'node_modules', '.bin', 'vite'), ['build', '--config', 'vite.payflow.config.ts'], { cwd: ROOT, stdio: 'inherit' });
const { chromium } = await loadPlaywright();
const server = await serve(OUT);
const port = server.address().port;
const browser = await chromium.launch();
fs.mkdirSync(dest, { recursive: true });
for (const lang of LANGS) {
  for (const [name, step, extra] of STEPS) {
    const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
    await page.goto(`http://127.0.0.1:${port}/?step=${step}&lang=${lang}${extra}`);
    await page.waitForSelector('html[data-ready="true"]');
    await page.waitForTimeout(200);
    const full = step.startsWith('modal-') || step.startsWith('chat-');
    const box = await page.locator('#root > div').boundingBox();
    await page.screenshot({ path: path.join(dest, `${name}-${lang}.png`), clip: { x: 0, y: 0, width: 390, height: full ? 760 : Math.ceil((box?.height ?? 330)) } });
    await page.close();
  }
}
await browser.close();
server.close();
console.log(`saved ${STEPS.length * LANGS.length} pictures in ${dest}`);
