// End-to-end smoke test with a real browser.
// Usage: node scripts/smoke.mjs <baseUrl> <chromePath> [screenshotDir]
// Registers with a passkey (virtual WebAuthn authenticator), visits all pages, reviews cards,
// logs out and logs back in with the passkey, and checks that data persisted on the server.
import puppeteer from 'puppeteer-core';

const [base = 'http://localhost:3999', chrome, shots] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
// The UI follows the browser language; the checks below look for German labels.
await page.evaluateOnNewDocument(() => localStorage.setItem('belajar-jerman.lang', 'de'));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

// Virtual passkey authenticator
const cdp = await page.createCDPSession();
await cdp.send('WebAuthn.enable');
await cdp.send('WebAuthn.addVirtualAuthenticator', {
  options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
});

const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && !/401|Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => shots && page.screenshot({ path: `${shots}/${name}.png` });
const clickText = async (text) => {
  const ok = await page.evaluate((t) => {
    const el = [...document.querySelectorAll('button, a')].find((b) => b.textContent?.trim().includes(t));
    if (el) el.click();
    return !!el;
  }, text);
  if (!ok) throw new Error(`Button "${text}" nicht gefunden`);
  await sleep(300);
};
const waitText = async (t, timeout = 10000) => {
  try {
    await page.waitForFunction((x) => document.body.innerText.includes(x), { timeout }, t);
  } catch (e) {
    await shot('FAILED');
    console.error(`Text "${t}" nicht gefunden. Seite:\n${(await page.evaluate(() => document.body.innerText)).slice(0, 600)}`);
    throw e;
  }
};

// 1. Register with passkey
await page.goto(base, { waitUntil: 'networkidle0' });
await shot('00-login');
await page.type('input[autocomplete^=username]', 'passkeyuser' + Date.now().toString(36));
await clickText('Passkey erstellen');
await waitText('Guten');
await shot('01-dashboard');

// 2. Visit every page
const routes = [
  '/de', '/de/vocab', '/de/grammar', '/de/grammar/a1-artikel', '/de/read', '/de/read/a1-vorstellung',
  '/practice', '/practice/de-meaning', '/practice/de-articles', '/tests', '/tests/A1', '/discover', '/progress', '/settings', '/account', '/journal',
];
for (const r of routes) {
  await page.goto(base + r, { waitUntil: 'networkidle0' });
  await sleep(300);
  const len = await page.evaluate(() => document.querySelector('main')?.innerText.length ?? 0);
  if (len < 30) errors.push(`leere Seite: ${r}`);
  await shot(`route${r.replaceAll('/', '_')}`);
}

// 3. Elasticsearch-backed vocabulary search
await page.goto(base + '/de/vocab', { waitUntil: 'networkidle0' });
await page.type('input[placeholder^="Suchen"]', 'Tisch');
await sleep(1200);
const searchOk = await page.evaluate(() => document.querySelector('main')?.innerText.includes('meja'));
if (!searchOk) errors.push('Suche: "Tisch" fand "meja" nicht');

// 4. Review session
await page.goto(base + '/review', { waitUntil: 'networkidle0' });
let reviewed = 0;
for (let i = 0; i < 6; i++) {
  const btns = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent?.trim() ?? ''));
  if (btns.includes('Aufdecken')) {
    await clickText('Aufdecken');
    await clickText('Gut');
    reviewed++;
  } else if (await page.$('main input[placeholder]')) {
    await page.type('main input[placeholder]', 'x');
    await clickText('Prüfen');
    await clickText('Nochmal');
    reviewed++;
  } else break;
}
await sleep(1000);

// 5. Create an MCP token on the account page
await page.goto(base + '/account', { waitUntil: 'networkidle0' });
await clickText('KI-Tutor (MCP)');
await clickText('Token erstellen');
await waitText('Dein neues Token');
await shot('account-mcp');

// 6. Logout and log back in with the passkey
await page.goto(base + '/account', { waitUntil: 'networkidle0' });
await clickText('Abmelden');
await waitText('Konto erstellen');
await clickText('Anmelden');
await waitText('Willkommen zurück');
await clickText('Mit Passkey anmelden');
await waitText('Lernen');
await page.goto(base, { waitUntil: 'networkidle0' });
await waitText('Guten');
const passkeyLogin = true;

const sync = await page.evaluate(async () => (await fetch('/api/sync')).json());
const account = await page.evaluate(async () => (await fetch('/api/account')).json());

console.log(
  JSON.stringify(
    { passkeyRegistration: true, passkeyLogin, reviewed, storedCards: sync.cards.length, passkeys: account.passkeys.length, tokens: account.tokens.length, searchOk, errors },
    null,
    2,
  ),
);
await browser.close();
process.exit(errors.length ? 1 : 0);
