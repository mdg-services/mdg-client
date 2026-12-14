#!/usr/bin/env node
/**
 * The layout check for Today's pump cards: `npm run check:layout`.
 *
 * Draws the Today screen with fixed data (scripts/layout, built by vite.layout.config.ts) in every
 * dealer language, on the phone widths dealers use, with the owner's real figures and with the
 * longest figures a card can be given, and measures each card in a real browser. It fails when:
 *
 *   - anything inside a card reaches past the card's edge,
 *   - a piece of text is wider than its own box (cut off, or running on under something else),
 *   - text sits on the card's picture (the coins, the tanker),
 *   - a card's name takes more than two lines, or its big figure more than one,
 *   - a row stops short of the grid's edge (a hole), or, for the owner's data from 380 px, the rows are
 *     not one, three, two, one (stock | variation, Kavach, water | credit, fuel order | sales).
 *
 * jsdom (the unit tests) cannot measure anything, which is how overflow kept reaching phones.
 *
 *   node scripts/layoutCheck.mjs                   build, check, print what failed
 *   node scripts/layoutCheck.mjs --shots <dir>     also save a picture of every card grid
 *   node scripts/layoutCheck.mjs --langs hl,hi --widths 360,402 --cases owner
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.layout-check');
const LANGS = ['hl', 'hi', 'en', 'or', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'ml', 'pa', 'ur'];
const WIDTHS = [360, 390, 402, 430];
const CASES = ['owner', 'stress'];
// The day the fixtures are written for: "Kal", "3 days left" and "old reading" read the clock.
const NOW = '2026-12-14T11:30:00+05:30';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const list = (name, fallback) => (arg(name) ? arg(name).split(',').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : fallback);
const langs = list('langs', LANGS);
const widths = list('widths', WIDTHS);
const cases = list('cases', CASES);
const shots = arg('shots');

async function loadPlaywright() {
  const extra = process.env.PLAYWRIGHT_MODULE ? [pathToFileURL(process.env.PLAYWRIGHT_MODULE).href] : [];
  for (const spec of [...extra, 'playwright', 'playwright-core', pathToFileURL(path.join(ROOT, '..', 'node_modules', 'playwright', 'index.mjs')).href]) {
    try {
      return await import(spec);
    } catch {
      // try the next place
    }
  }
  throw new Error('Playwright not found. Install it (npm i -D playwright) or run from the mdg-service checkout.');
}

function serve(dir) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const target = fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(dir, 'index.html');
    res.writeHead(200, { 'content-type': types[path.extname(target)] ?? 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** Runs in the page: every problem in every pump card. */
function measure() {
  const problems = [];
  const text = (el) => (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  for (const card of document.querySelectorAll('.mobile-today__tile > :is(button, a)')) {
    const name = card.parentElement.dataset.tile;
    const box = card.getBoundingClientRect();
    const art = card.querySelector('.mobile-today__tile-art');
    const artBox = art?.getBoundingClientRect();
    const parts = [...card.querySelectorAll('*')].filter(
      (el) => !el.closest('.mobile-today__backdrop, .mobile-today__tile-art') && el.getBoundingClientRect().width > 0,
    );
    for (const el of parts) {
      const r = el.getBoundingClientRect();
      if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.bottom > box.bottom + 0.5) {
        problems.push({ card: name, problem: 'reaches past the card', text: text(el) });
      }
      const hasOwnText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (hasOwnText && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') {
        problems.push({ card: name, problem: 'text wider than its box', text: text(el) });
      }
      if (hasOwnText && artBox) {
        const range = document.createRange();
        range.selectNodeContents(el);
        for (const line of range.getClientRects()) {
          if (overlap(line, artBox) > 12) {
            problems.push({ card: name, problem: 'text on the picture', text: text(el) });
            break;
          }
        }
      }
    }
    const title = card.querySelector('.mobile-today__tile-title');
    if (title) {
      const lh = parseFloat(getComputedStyle(title).lineHeight) || 16;
      const label = title.querySelector('[data-tile-name]') ?? title;
      if (label.getBoundingClientRect().height > lh * 2 + 2) problems.push({ card: name, problem: 'name on more than two lines', text: text(title) });
    }
    for (const value of card.querySelectorAll('[data-tile-value]')) {
      // A figure keeps to one line; a value in words ("All fine", "Delivered") may take two.
      const lines = value.dataset.tileValue === 'words' ? 2 : 1;
      const fs = parseFloat(getComputedStyle(value).fontSize);
      if (value.getBoundingClientRect().height > fs * (lines + 0.6)) {
        problems.push({ card: name, problem: lines === 1 ? 'figure on more than one line' : 'value on more than two lines', text: text(value) });
      }
    }
  }
  // The rows: cards grouped by where they start, and no row left short of the grid's right edge.
  const grid = document.querySelector('.mobile-today__tiles').getBoundingClientRect();
  const rows = [];
  for (const li of document.querySelectorAll('.mobile-today__tiles > li')) {
    const r = li.getBoundingClientRect();
    const row = rows.find((x) => Math.abs(x.top - r.top) < 4);
    if (row) {
      row.ids.push(li.dataset.tile);
      row.right = Math.max(row.right, r.right);
    } else rows.push({ top: r.top, ids: [li.dataset.tile], right: r.right });
  }
  for (const row of rows) {
    if (row.right < grid.right - 1) problems.push({ card: row.ids.join('+'), problem: 'row leaves a hole', text: '' });
  }
  return { problems, rows: rows.map((x) => x.ids.join(',')) };
}

/** The owner's own phone, 380 px and wider: one, three, two, one. */
const OWNER_ROWS = ['stock', 'variation,kavach,water', 'dues,tanker', 'sales'];

async function main() {
  execFileSync(path.join(ROOT, 'node_modules', '.bin', 'vite'), ['build', '--config', 'vite.layout.config.ts'], { cwd: ROOT, stdio: 'ignore' });
  const { chromium } = await loadPlaywright();
  const server = await serve(OUT);
  const base = `http://127.0.0.1:${server.address().port}/`;
  // Playwright's own Chromium, or the Chrome on this machine when that is not downloaded.
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const failures = [];
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: shots ? 2 : 1, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(NOW));
    for (const name of cases) {
      for (const lang of langs) {
        await page.goto(`${base}?lang=${lang}&case=${name}`);
        await page.waitForSelector('html[data-ready] .mobile-today__tile');
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(450); // the cards rise in over 380 ms
        const { problems, rows } = await page.evaluate(measure);
        for (const p of problems) failures.push({ width, case: name, lang, ...p });
        if (name === 'owner' && width >= 380 && rows.join(' | ') !== OWNER_ROWS.join(' | ')) {
          failures.push({ width, case: name, lang, card: 'rows', problem: 'not one, three, two, one', text: rows.join(' | ') });
        }
        if (shots) {
          const grid = page.locator('.mobile-today__tiles');
          await grid.scrollIntoViewIfNeeded();
          await grid.screenshot({ path: path.join(shots, `${name}-${lang}-${width}.png`) });
        }
      }
    }
    await context.close();
  }
  await browser.close();
  server.close();
  const runs = widths.length * cases.length * langs.length;
  if (failures.length === 0) {
    console.log(`Layout check: every pump card fits (${runs} screens: ${langs.length} languages x ${widths.length} widths x ${cases.length} data sets).`);
    return;
  }
  const seen = new Set();
  for (const f of failures) {
    const key = `${f.case} ${f.card} ${f.problem} ${f.lang}`;
    if (seen.has(key)) continue;
    seen.add(key);
    console.log(`${f.case.padEnd(6)} ${String(f.width).padEnd(4)} ${f.lang.padEnd(3)} ${String(f.card).padEnd(10)} ${f.problem.padEnd(28)} "${f.text}"`);
  }
  console.log(`\nLayout check FAILED: ${failures.length} problems on ${runs} screens.`);
  process.exitCode = 1;
}

await main();
