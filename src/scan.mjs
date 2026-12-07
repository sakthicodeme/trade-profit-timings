// Runs the app's own Trade Profit engine in headless Chromium, so results match the app exactly.
import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export async function scanAll(cfg, dateISO) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => console.warn('[app error]', String(e.message).slice(0, 200)));
    await page.goto(pathToFileURL(path.resolve(cfg.appFile)).href, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => document.getElementById('tpGo') && typeof Astronomy !== 'undefined', null, { timeout: 60000 });
    await page.waitForTimeout(1500); // let the app finish init()
    const result = {};
    for (const loc of cfg.locations) {
      result[loc.name] = await page.evaluate(async ({ loc, dateISO, cfg }) => {
        const $ = id => document.getElementById(id);
        $('tpLat').value = loc.lat; $('tpLon').value = loc.lon; $('tpTz').value = cfg.timezone;
        $('tpFrom').value = dateISO; $('tpTo').value = dateISO;
        $('tpT1').value = cfg.window.from; $('tpT2').value = cfg.window.to;
        $('tpAyan').value = cfg.ayanamsa; $('tpShow').value = cfg.mode;
        $('tpOut').innerHTML = ''; $('tpMsg').textContent = '';
        $('tpGo').click();
        for (let i = 0; i < 900; i++) {
          await new Promise(r => setTimeout(r, 200));
          const m = $('tpMsg').textContent;
          if (!$('tpGo').disabled && /^\d+ windows|^Error|^Choose|^Please|^The /.test(m)) break;
        }
        const msg = $('tpMsg').textContent;
        if (!/^\d+ windows/.test(msg)) return { error: msg || 'timed out' };
        const rows = [...document.querySelectorAll('#tpOut li.tprow')].map(li => {
          const subs = [...li.querySelectorAll('.tpd > div')].slice(0, -1).map(d => {
            const t = d.textContent.split(' · ')[0];
            return { text: t.replace(/\s*Strong\s*$/, ''), strong: /Strong\s*$/.test(t) };
          });
          return { startMs: +li.dataset.s, endMs: +li.dataset.e, subs };
        });
        return { rows };
      }, { loc, dateISO, cfg });
      if (result[loc.name].error) throw new Error(`${loc.name}: ${result[loc.name].error}`);
    }
    return result;
  } finally { await browser.close(); }
}
