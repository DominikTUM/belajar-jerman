// Takes the screenshots used in docs/ (Indonesian and German UI, phone and desktop).
// Usage: node scripts/screenshots.mjs <baseUrl> <chromePath> <outDir>
// Needs a running app with ALLOW_REGISTRATION=true, ORIGIN=<baseUrl>, RP_ID=localhost and seeded content.
// Registers a throw-away user per language with a virtual passkey and reviews a few cards for realistic data.
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const [base = 'http://localhost:3999', chrome, out = 'docs/screenshots'] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const L = {
  id: { create: 'Buat passkey', reveal: 'Tampilkan', good: 'Bagus', check: 'Periksa', again: 'Ulangi', greet: 'Selamat' },
  de: { create: 'Passkey erstellen', reveal: 'Aufdecken', good: 'Gut', check: 'Prüfen', again: 'Nochmal', greet: 'Guten' },
};

const PAGES = [
  ['dashboard', '/', 'both'],
  ['de-hub', '/de', 'both'],
  ['de-vocab', '/de/vocab'],
  ['de-grammar', '/de/grammar'],
  ['de-grammar-lesson', '/de/grammar/a1-artikel', 'both'],
  ['de-readings', '/de/read'],
  ['de-reading', '/de/read/a1-vorstellung', 'both'],
  ['practice', '/practice'],
  ['tests', '/tests'],
  ['discover', '/discover'],
  ['progress', '/progress', 'both'],
  ['journal', '/journal'],
  ['settings', '/settings'],
];

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });

for (const lang of ['id', 'de']) {
  const T = L[lang];
  const dir = `${out}/${lang}`;
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.evaluateOnNewDocument((l) => localStorage.setItem('belajar-jerman.lang', l), lang);
  const phone = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const desktop = { width: 1280, height: 800, deviceScaleFactor: 1.5 };
  await page.setViewport(phone);

  const cdp = await page.createCDPSession();
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });

  const shot = (name) => page.screenshot({ path: `${dir}/${name}.png` });
  const clickText = async (text) => {
    const ok = await page.evaluate((t) => {
      const el = [...document.querySelectorAll('button, a')].find((b) => b.textContent?.trim().includes(t));
      el?.click();
      return !!el;
    }, text);
    if (!ok) throw new Error(`"${text}" not found`);
    await sleep(350);
  };
  const settle = async () => {
    await page.waitForNetworkIdle({ idleTime: 400, timeout: 15000 }).catch(() => {});
    await sleep(400);
  };

  // login + registration
  await page.goto(base, { waitUntil: 'networkidle0' });
  await page.type('input[autocomplete^=username]', `docs${lang}${Date.now().toString(36)}`);
  await shot('login');
  await clickText(T.create);
  await page.waitForFunction((g) => document.body.innerText.includes(g), { timeout: 15000 }, T.greet);
  await settle();

  // review a few cards: capture front and back once, then answer
  await page.goto(`${base}/review`, { waitUntil: 'networkidle0' });
  await settle();
  await shot('review-front');
  let n = 0;
  for (let i = 0; i < 12; i++) {
    const btns = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent?.trim() ?? ''));
    if (btns.some((b) => b.includes(T.reveal))) {
      await clickText(T.reveal);
      if (n === 0) await shot('review-back');
      await clickText(T.good);
      n++;
    } else if (await page.$('main input[placeholder]')) {
      await page.type('main input[placeholder]', 'x');
      await clickText(T.check);
      await shot(n === 1 ? 'review-typed' : '_tmp');
      await clickText(T.again);
      n++;
    } else break;
  }

  for (const [name, path, both] of PAGES) {
    await page.setViewport(phone);
    await page.goto(base + path, { waitUntil: 'networkidle0' });
    await settle();
    await shot(name);
    if (both) {
      await page.setViewport(desktop);
      await settle();
      await page.screenshot({ path: `${dir}/${name}-desktop.png` });
    }
  }
  await ctx.close();
  console.log(`${lang}: done (${n} cards reviewed)`);
}
await browser.close();
