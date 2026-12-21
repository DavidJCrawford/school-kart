// Run: npm i --no-save playwright && npx playwright install webkit chromium && npm run dev, then: node scripts/phone-test.mjs [device-name-filter]
// Phone test suite: first-run flow, layout, zoom, ground colour and driving with touches.
import { webkit, chromium, devices } from 'playwright';
import fs from 'fs';
const BASE = process.env.BASE ?? 'http://localhost:5173/school-kart/';
const OUT = process.env.OUT ?? 'phone-test-shots';
fs.mkdirSync(OUT, { recursive: true });
const runs = [
  ['webkit', 'iPhone SE'], ['webkit', 'iPhone 13 Mini'], ['webkit', 'iPhone 15'], ['webkit', 'iPhone 15 Pro Max'],
  ['chromium', 'Galaxy S24'], ['chromium', 'Galaxy A55'], ['chromium', 'Galaxy S8'], ['chromium', 'Pixel 7'],
  ['webkit', 'iPad Mini'], ['webkit', 'iPad (gen 7)'], ['webkit', 'iPad Pro 11'], ['chromium', 'Galaxy Tab S4'], ['chromium', 'Galaxy Tab S9'],
];
const only = process.argv[2]; const results = [];
for (const [engine, name] of runs) {
  if (only && !name.includes(only)) continue;
  const d = devices[name]; const land = { width: d.viewport.height, height: d.viewport.width };
  const b = await (engine === 'webkit' ? webkit : chromium).launch();
  const ctx = await b.newContext({ ...d, viewport: land, screen: land });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const r = { device: name, engine, size: `${land.width}x${land.height}`, problems: [] };
  const bad = m => r.problems.push(m);
  const tap = async re => { const el = p.locator('button', { hasText: re }).first(); await el.tap(); await p.waitForTimeout(700); };
  const cdp = engine === 'chromium' ? await ctx.newCDPSession(p) : null;
  const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: q[2] ?? i })) });
  try {
    await p.goto(BASE); await p.waitForTimeout(3500);
    if (!(await p.evaluate(() => document.documentElement.classList.contains('touch')))) bad('touch mode not detected');
    await tap(/^(Start|Race)$/);
    const g = await p.evaluate(() => ({ focus: document.activeElement?.tagName, scale: visualViewport.scale }));
    if (g.focus === 'INPUT') bad('nickname box got focus (keyboard would open)');
    if (await p.locator('button', { hasText: /Next/ }).count()) await tap(/Next/);
    const pk = await p.evaluate(() => { const el = document.querySelector('.panel'); return { sh: el.scrollHeight, h: innerHeight }; });
    if (pk.sh > pk.h) bad(`picker taller than screen (${pk.sh} > ${pk.h}), scrolls`);
    await p.locator('button', { hasText: /Race!/ }).first().scrollIntoViewIfNeeded();
    await tap(/Race!/);
    await p.waitForTimeout(7500);
    await p.screenshot({ path: `${OUT}/${name.replace(/ /g, '_')}-race.png` });
    // layout: controls on screen and not overlapping each other or the HUD
    const lay = await p.evaluate(() => {
      const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { s, l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      const items = ['.dpad', '.pedals', '.tmenu', '.hud .tl', '.hud .tc', '.hud .tr', '.hud .br', '.hud .bl'].map(R).filter(Boolean);
      const over = []; const off = [];
      for (const a of items) { if (a.l < 0 || a.t < 0 || a.r > innerWidth + 0.5 || a.b > innerHeight + 0.5) off.push(a.s);
        for (const c of items) if (a.s < c.s && a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b) over.push(a.s + ' / ' + c.s); }
      const sz = s => { const e = document.querySelector(s).getBoundingClientRect(); return Math.round(Math.min(e.width, e.height)); };
      window.__mini = !!R('.hud .bl');
      return { over, off, gas: sz('.tbtn.gas'), brake: sz('.tbtn.brake'), dir: sz('.dpad .left') };
    });
    lay.over.forEach(o => bad('overlap: ' + o)); lay.off.forEach(o => bad('off screen: ' + o));
    if (lay.brake < 44 || lay.dir < 44) bad(`buttons smaller than 44 px (brake ${lay.brake}, steer ${lay.dir})`);
    r.buttons = `gas ${lay.gas}, brake ${lay.brake}, steer ${lay.dir}, minimap ${await p.evaluate(() => window.__mini ? 'yes' : 'no')}`;
    // ground colour: sample the middle band of the screenshot (no HUD there)
    const png = await p.screenshot({ clip: { x: land.width * 0.3, y: land.height * 0.3, width: land.width * 0.4, height: land.height * 0.35 }, scale: 'css' });
    const mean = await p.evaluate(async b64 => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let s = [0, 0, 0], n = 0, dark = 0;
      for (let i = 0; i < d.length; i += 16) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; if (d[i] + d[i + 1] + d[i + 2] < 60) dark++; }
      return { rgb: s.map(v => Math.round(v / n)), darkPct: Math.round(100 * dark / n) };
    }, png.toString('base64'));
    r.ground = mean;
    if (mean.darkPct > 40) bad(`ground looks black (${mean.darkPct}% near-black)`);
    // drive: hold gas 2.5 s, then gas + right 1.5 s
    const pos = await p.evaluate(() => { const c = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; return { gas: c('.tbtn.gas'), right: c('.dpad .right'), left: c('.dpad .left'), drift: c('.tbtn.drift') }; });
    const speed = () => p.evaluate(() => +document.querySelector('.sn').textContent);
    if (cdp) {
      await touch('touchStart', [[...pos.gas, 1]]); await p.waitForTimeout(1300);
      r.speedGas = await speed(); await p.waitForTimeout(1200);
      await touch('touchStart', [[...pos.gas, 1], [...pos.right, 2]]); await p.waitForTimeout(400);
      r.litRight = await p.evaluate(() => document.querySelector('.dpad .right').classList.contains('on'));
      // slide the steering thumb across to the left button
      await touch('touchMove', [[...pos.gas, 1], [...pos.left, 2]]); await p.waitForTimeout(400);
      r.litLeftAfterSlide = await p.evaluate(() => document.querySelector('.dpad .left').classList.contains('on') && !document.querySelector('.dpad .right').classList.contains('on'));
      await touch('touchEnd', []); await p.waitForTimeout(200);
      const stuck = await p.evaluate(() => document.querySelectorAll('.touchpad .on').length);
      if (stuck) bad('a control stayed lit after letting go');
      // rapid double taps on gas and brake must not zoom the page
      for (const q of [pos.gas, pos.gas, pos.drift, pos.drift]) { await touch('touchStart', [[...q, 5]]); await touch('touchEnd', []); await p.waitForTimeout(90); }
    } else {
      await p.evaluate(async () => {
        const fire = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, clientX: x, clientY: y, pointerType: 'touch' }));
        const gas = document.querySelector('.tbtn.gas'), g = gas.getBoundingClientRect();
        fire(gas, 'pointerdown', 31, g.x + g.width / 2, g.y + g.height / 2); await new Promise(r => setTimeout(r, 1300));
        window.__sp = +document.querySelector('.sn').textContent; fire(gas, 'pointerup', 31, 0, 0);
      });
      r.speedGas = await p.evaluate(() => window.__sp);
      for (let i = 0; i < 2; i++) await p.touchscreen.tap(...pos.gas);
    }
    if (!(r.speedGas > 10)) bad(`gas did not drive (speed ${r.speedGas})`);
    if (cdp && !r.litRight) bad('right steer did not light');
    if (cdp && !r.litLeftAfterSlide) bad('sliding to left did not switch steering');
    const z = await p.evaluate(() => ({ scale: visualViewport.scale, sx: scrollX, sy: scrollY }));
    if (z.scale !== 1 || z.sx || z.sy) bad(`page zoomed/scrolled: ${JSON.stringify(z)}`);
    // pause pill works
    if (cdp) { await touch('touchStart', [[...(await p.evaluate(() => { const r = document.querySelector('[data-act=pause]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })), 7]]); await touch('touchEnd', []); await p.waitForTimeout(400);
      if (!(await p.locator('text=Paused').count())) bad('pause button did not pause'); }
    // held upright: the rotate prompt covers the game and names the right device
    const pc = await b.newContext({ ...d });
    const pp = await pc.newPage(); await pp.goto(BASE); await pp.waitForTimeout(2500);
    r.portrait = await pp.evaluate(() => { const el = document.querySelector('.rotate'); return el && getComputedStyle(el).display !== 'none' ? el.querySelector('h2').textContent : 'NOT SHOWN'; });
    if (r.portrait === 'NOT SHOWN') bad('no rotate prompt when upright');
    await pc.close();
  } catch (e) { bad('crashed: ' + e.message.split('\n')[0]); }
  if (errs.length) r.problems.push(...errs.slice(0, 3).map(e => 'page error: ' + e));
  results.push(r); await b.close();
  console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${engine.padEnd(8)} ${name.padEnd(18)} ${r.size.padEnd(9)} speed ${r.speedGas} | ${r.buttons} | ground ${r.ground?.rgb} | upright: ${r.portrait}` + (r.problems.length ? '\n       - ' + r.problems.join('\n       - ') : ''));
}
