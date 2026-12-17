import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.OCEP_PLAYWRIGHT_MODULE);
const state = JSON.parse(await readFile(resolve(homedir(), '.codex/backups/OCEP/qa-state.json'), 'utf8'));
const results = [];
const browser = await chromium.launch({ headless: true, ...(process.env.OCEP_BROWSER_PATH ? { executablePath: process.env.OCEP_BROWSER_PATH } : {}) });
const root = 'http://127.0.0.1:5173';
await mkdir('test-results', { recursive: true });
const record = (scenario, pass, extra = {}) => { results.push({ scenario, pass, ...extra }); if (!pass) console.log(JSON.stringify(results.at(-1))); };
const visit = (page, url) => page.goto(url, { waitUntil: 'domcontentloaded' });
const widths = [320, 375, 390, 768, 1024, 1280, 1440, 1920];
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const route of ['/login', '/register', '/']) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await visit(page, root+route);
      if (route !== '/') await page.waitForSelector('.o-auth-form');
      await page.waitForTimeout(250);
      record(`Public ${route} at ${width}px`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), { errors: [...errors], overflow: await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth+1).slice(0,8).map(e => ({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right}))) });
      if (width === 390 || width === 1440) await page.screenshot({ path: `test-results/public-${route.slice(1)||'home'}-${width}.png`, fullPage: true });
    }
  }
  await visit(page, root+'/dashboard/koordinator/users');
  await page.waitForURL('**/login');
  record('Unauthenticated route redirects to login', true);
  await context.close();
  for (const role of ['koordinator', 'kaprodi', 'mentor', 'mahasiswa']) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await visit(page, root+'/login');
    await page.locator('input[type=email]').fill(role === 'mahasiswa' ? '241150129@budiluhur.ac.id' : `${role}@budiluhur.ac.id`);
    await page.locator('input[autocomplete=current-password]').fill(state.password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await page.waitForURL(`**/dashboard/${role}/dashboard`);
    await page.getByRole('combobox', { name: 'Filter periode OCEP' }).selectOption(state.period);
    await page.waitForSelector('.o-welcome');
    record(`UI login ${role}`, true);
    const tabs = role === 'koordinator' ? ['dashboard','registrations','selection','periods','classes','placement','groups','sessions','materials','announcements','attendance','templates','completion','history','users','rolelogs','profile'] : role === 'kaprodi' ? ['dashboard','registrations','candidates','history','classes','attendance','profile'] : role === 'mentor' ? ['dashboard','classes','groups','sessions','materials','announcements','attendance','import','history','profile'] : ['dashboard','registration','documents','classes','sessions','materials','announcements','profile'];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const tab of tabs) {
        await visit(page, `${root}/dashboard/${role}/${tab}`);
        await page.waitForSelector('.o-main');
        await page.waitForTimeout(70);
        const overflow = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
        const denied = await page.getByText('Halaman ini tidak tersedia untuk peran Anda.').count();
        record(`${role}/${tab} ${width}px`, overflow.scrollWidth <= overflow.width && !denied, { ...overflow, errors: [...errors] });
      }
      if (width === 390 || width === 1440) {
        await visit(page, `${root}/dashboard/${role}/dashboard`);
        await page.waitForSelector('.o-stats, .o-welcome');
        await page.screenshot({ path: `test-results/${role}-dashboard-${width}.png`, fullPage: true });
      }
    }
    await visit(page, `${root}/dashboard/${role === 'koordinator' ? 'mahasiswa' : 'koordinator'}/users`);
    await page.getByText('Halaman ini tidak tersedia untuk peran Anda.').waitFor();
    record(`Other-role URL denied for ${role}`, true);
    record(`No React runtime errors for ${role}`, errors.length === 0, { errors });
    if (role === 'koordinator') {
      await page.setViewportSize({ width: 320, height: 700 });
      await visit(page, `${root}/dashboard/koordinator/classes`);
      await page.getByRole('button', { name: 'Tambah kelas', exact: true }).click();
      await page.getByRole('dialog').waitFor();
      record('Mobile create dialog fits viewport', await page.getByRole('dialog').evaluate(el => el.getBoundingClientRect().width <= innerWidth));
      await page.screenshot({ path: 'test-results/create-class-modal-320.png', fullPage: true });
      await page.keyboard.press('Escape');
      record('Dialog closes with Escape', await page.getByRole('dialog').count() === 0);
      await page.getByRole('button', { name: 'Buka navigasi' }).click();
      await page.waitForFunction(() => document.querySelector('.o-sidebar').getBoundingClientRect().x === 0);
      record('Mobile sidebar opens', await page.locator('.o-sidebar').evaluate(el => el.getBoundingClientRect().x === 0));
      await page.keyboard.press('Escape');
      record('Mobile sidebar closes with Escape', !(await page.locator('.o-sidebar').evaluate(el => el.classList.contains('open'))));
    }
    await context.close();
  }
  const prod = await browser.newPage();
  for (const route of ['/OCEP/', '/OCEP/login', '/OCEP/register', '/OCEP/dashboard/koordinator/users']) {
    const response = await prod.goto('http://127.0.0.1'+route);
    record(`Apache refresh ${route}`, response.status() === 200);
  }
} finally {
  await browser.close();
  await writeFile('documentation/browser-test-results.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify({ total: results.length, passed: results.filter(r => r.pass).length, failed: results.filter(r => !r.pass).length }));
}
