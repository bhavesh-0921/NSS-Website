import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] || 'http://localhost:4173';
const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const browser = await puppeteer.launch({ executablePath: EXE, headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text().slice(0, 160)}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${String(e).slice(0, 200)}`));

await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 3500));
const report = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const out = { scrollWidth: document.documentElement.scrollWidth, vw, issues: [], book: null };
  if (out.scrollWidth > vw + 1) {
    const offenders = new Set();
    document.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > vw + 6 || r.left < -6)) {
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.position === 'absolute') return;
        offenders.add(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 3).join('.')} w=${Math.round(r.width)} right=${Math.round(r.right)}`);
      }
    });
    out.issues = [...offenders].slice(0, 8);
  }
  // flipbook state
  const stf = document.querySelector('[data-pf-mounted]');
  if (stf) {
    const r = stf.getBoundingClientRect();
    out.book = `flipbook host w=${Math.round(r.width)} right=${Math.round(r.right)}`;
    const canv = stf.querySelector('canvas');
    if (canv) {
      const cr = canv.getBoundingClientRect();
      out.book += ` | canvas w=${Math.round(cr.width)} right=${Math.round(cr.right)}`;
    }
  } else out.book = 'flipbook NOT mounted';
  return out;
});
console.log(JSON.stringify(report, null, 2));
console.log('--- console ---');
console.log(logs.slice(0, 12).join('\n'));
// scroll to flipbook and screenshot
await page.evaluate(() => document.querySelector('#magazine')?.scrollIntoView());
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: 'C:/Users/Dell/Music/Desktop/NSS/scripts/shot-flipbook-mobile.png' });
await browser.close();

