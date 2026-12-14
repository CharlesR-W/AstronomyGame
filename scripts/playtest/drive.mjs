// Drive the game by mouse and keyboard only, as a player would, and take a screenshot.
// For blind playtests: the tester sees pixels and nothing else.
//
//   node scripts/playtest/drive.mjs start [--url '?ch=one&fresh&reset']   start a browser (stays up)
//   node scripts/playtest/drive.mjs do <action>... [--shot out.png]       act, then screenshot
//   node scripts/playtest/drive.mjs stop
//
// Actions:  click:x,y   dbl:x,y   move:x,y   drag:x1,y1,x2,y2   scroll:x,y,dy
//           key:Enter   type:some text   wait:ms   altdrag:.. shiftdrag:..
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const PORT = +opt('port', 9377);
const dir = join(tmpdir(), `longwatch-playtest-${PORT}`);
const pidFile = join(dir, 'pid');
const base = 'http://astronomygame-84471f.localhost:8771/index.html';

if (cmd === 'start') {
  if (existsSync(pidFile)) { try { process.kill(+readFileSync(pidFile, 'utf8')); } catch { /* gone */ } }
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const child = spawn('/usr/bin/chromium', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(dir, 'profile')}`,
    '--window-size=1366,768', '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { detached: true, stdio: 'ignore' });
  child.unref();
  writeFileSync(pidFile, String(child.pid));
  for (let i = 0; i < 50; i++) {
    try { const b = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`); const page = b.contexts()[0].pages()[0];
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto(base + opt('url', '?fresh&reset'), { waitUntil: 'load' }); await page.waitForTimeout(600);
      if (opt('shot', '')) await page.screenshot({ path: opt('shot') });
      await b.close(); console.log('started'); process.exit(0);
    } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  console.log('browser did not start'); process.exit(1);
}
if (cmd === 'stop') {
  try { process.kill(+readFileSync(pidFile, 'utf8')); } catch { /* gone */ }
  rmSync(dir, { recursive: true, force: true }); console.log('stopped'); process.exit(0);
}
if (cmd === 'do') {
  const b = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
  const page = b.contexts()[0].pages()[0];
  // the viewport override lapses between connections: restore it and let the page lay out and redraw
  // before acting, or the first click lands on hit targets from the smaller layout
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.bringToFront();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const nums = (s) => s.split(',').map(Number);
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) { i++; continue; }
    const k = a.slice(0, a.indexOf(':')), v = a.slice(a.indexOf(':') + 1);
    if (k === 'click') { const [x, y] = nums(v); await page.mouse.click(x, y); }
    else if (k === 'dbl') { const [x, y] = nums(v); await page.mouse.dblclick(x, y); }
    else if (k === 'move') { const [x, y] = nums(v); await page.mouse.move(x, y, { steps: 4 }); }
    else if (k === 'drag' || k === 'altdrag' || k === 'shiftdrag') {
      const [x1, y1, x2, y2] = nums(v); const mod = k === 'altdrag' ? 'Alt' : k === 'shiftdrag' ? 'Shift' : null;
      if (mod) await page.keyboard.down(mod);
      await page.mouse.move(x1, y1); await page.mouse.down(); await page.mouse.move(x2, y2, { steps: 12 }); await page.mouse.up();
      if (mod) await page.keyboard.up(mod);
    }
    else if (k === 'scroll') { const [x, y, dy] = nums(v); await page.mouse.move(x, y); await page.mouse.wheel(0, dy); }
    else if (k === 'key') await page.keyboard.press(v);
    else if (k === 'type') await page.keyboard.type(v);
    else if (k === 'wait') await page.waitForTimeout(+v);
    else { console.log(`unknown action: ${a}`); }
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(250);
  const shot = opt('shot', '');
  if (shot) { await page.bringToFront(); await page.screenshot({ path: shot }); console.log(`shot: ${shot}`); }
  await b.close(); process.exit(0);
}
console.log('usage: drive.mjs start|do|stop');
