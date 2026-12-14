// Run a chapter's solver bot in the real page.
//   node scripts/bot/play.mjs one [--bot file] [--upto step] [--shot out.png] [--after 'js'] [--wait ms]
// Prints what the bot reports (which spoils the chapter).
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const args = process.argv.slice(2);
const ch = args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const src = readFileSync(new URL(`./${opt('bot', ch)}.js`, import.meta.url), 'utf8');
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: +opt('dpr', 1) });
page.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(`http://astronomygame-84471f.localhost:8771/index.html?ch=${ch}&fresh${opt('keep', '') ? '' : '&reset'}`, { waitUntil: 'load' });
await page.waitForFunction(() => window.game?.G?.ch, null, { timeout: 20000 });
const res = await page.evaluate(`${src}; play(window.game, ${JSON.stringify(opt('upto', null))})`).catch((e) => `bot failed: ${e.message}`);
console.log(JSON.stringify(res));
const after = opt('after', '');
if (after) await page.evaluate(`(async () => { ${after} })()`).catch((e) => console.log('after failed:', e.message));
await page.waitForTimeout(+opt('wait', 500));
if (opt('shot', '')) await page.screenshot({ path: opt('shot') });
await browser.close();
