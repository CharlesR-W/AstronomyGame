// Screenshot the game through the always-on page server.
//   node scripts/shot.mjs out.png [--url '?ch=one&fresh'] [--eval 'js run in the page'] [--wait ms] [--size 1366x768]
// Prints console errors.  The eval may be async; `game` is the page's window.game.
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const out = args[0] || 'shot.png';
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const [w, h] = opt('size', '1366x768').split('x').map(Number);
const base = 'http://astronomygame-84471f.localhost:8771/index.html';

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +opt('dpr', 1) });
page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(base + opt('url', '?fresh'), { waitUntil: 'load' });
await page.waitForFunction(() => window.game?.G?.ch, null, { timeout: 15000 }).catch(() => console.log('game did not start'));
await page.waitForTimeout(400);
const code = opt('eval', '');
if (code) {
  const res = await page.evaluate(`(async () => { ${code} })()`).catch((e) => `eval failed: ${e.message}`);
  if (res !== undefined) console.log(typeof res === 'string' ? res : JSON.stringify(res));
}
await page.waitForTimeout(+opt('wait', 500));
await page.screenshot({ path: out });
await browser.close();
