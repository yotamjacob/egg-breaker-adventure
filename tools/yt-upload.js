#!/usr/bin/env node
// ============================================================
//  Cloud YouTube Shorts uploader for the Egg Smash Adventures channel
//  (runs in GitHub Actions). Drives YouTube Studio in headless Chromium,
//  signed in with the YT_COOKIES secret (written by tools/save-login.js).
//  The Composio/Data API route is NOT used: YouTube deleted the API test
//  upload within a minute (agents/LEARNINGS.md, 2026-11-29).
//
//    node tools/yt-upload.js check     confirm Studio opens on the game channel
//    node tools/yt-upload.js           upload the first `ready` row of agents/yt-queue.md
//                                      and publish it Public now (the workflow runs at the slot time)
//
//  yt-queue.md row format: | clips/x.mp4 | Title | 2026-12-09 17:00 | - | ready |
//  On success the row becomes: | ... | https://youtube.com/shorts/<id> | live |
// ============================================================
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const QUEUE = path.join(ROOT, 'agents/yt-queue.md');
const CHANNEL = 'UCdA6msDaRQkqxuHLCWwUXnQ';
const DESCRIPTION = 'Free egg-smashing collection game. No ads. Play in your browser: https://www.eggbreakeradventure.com/?utm_source=youtube&utm_medium=shorts\n' +
  'Android: https://play.google.com/store/apps/details?id=com.eggbreakeradventures.app\n#shorts #indiegame #mobilegame #pixelart';
const cmd = process.argv[2] || 'upload';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = o => console.log(JSON.stringify(o));

function loadCookies() {
  const raw = (process.env.YT_COOKIES || '').trim();
  if (!raw) throw new Error('YT_COOKIES is not set');
  return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')).map(c => {
    const o = { name: c.name, value: c.value, domain: c.domain, path: c.path || '/', secure: !!c.secure, httpOnly: !!c.httpOnly };
    if (c.expires && c.expires > 0) o.expires = c.expires;
    if (['Strict', 'Lax', 'None'].includes(c.sameSite)) o.sameSite = c.sameSite;
    return o;
  });
}

async function openStudio() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1400, height: 1000 }, locale: 'en-US', timezoneId: 'Asia/Jerusalem',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
  });
  await ctx.addCookies(loadCookies());
  const page = await ctx.newPage();
  await page.goto(`https://studio.youtube.com/channel/${CHANNEL}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await sleep(8000);
  if (/accounts\.google\.com|signin|ServiceLogin/.test(page.url())) throw new Error('STOP: Google asks to sign in again (refresh YT_COOKIES with tools/save-login.js youtube)');
  if (!page.url().includes(CHANNEL)) throw new Error('STOP: Studio opened ' + page.url() + ', not the game channel');
  return { browser, page };
}

function parseRows(src) {
  return src.split('\n').map((line, i) => {
    const c = line.split('|').map(s => s.trim());
    if (c.length < 7 || !/^clips\/[\w.-]+\.mp4$/.test(c[1])) return null;
    return { i, line, clip: c[1], title: c[2], when: c[3], url: c[4], status: c[5] };
  }).filter(Boolean);
}

async function upload(page, file, title) {
  await page.goto(`https://studio.youtube.com/channel/${CHANNEL}/videos/upload?d=ud`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: 'attached', timeout: 60000 });
  await input.setInputFiles(file);
  const titleBox = page.locator('#title-textarea #textbox').first();
  await titleBox.waitFor({ timeout: 120000 });
  await sleep(2000);
  await titleBox.click();
  await page.keyboard.press('Meta+A').catch(() => {});
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type(title, { delay: 20 });
  const desc = page.locator('#description-textarea #textbox').first();
  await desc.click();
  await page.keyboard.type(DESCRIPTION, { delay: 5 });
  await page.locator('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]').first().click({ timeout: 30000 });
  // Details -> Video elements -> Checks -> Visibility
  for (let i = 0; i < 3; i++) { await page.locator('#next-button').first().click({ timeout: 30000 }); await sleep(2500); }
  await page.locator('tp-yt-paper-radio-button[name="PUBLIC"]').first().click({ timeout: 30000 });
  await sleep(1500);
  const link = await page.locator('a[href*="youtube.com/shorts/"], a[href*="youtu.be/"]').first().getAttribute('href', { timeout: 120000 });
  const id = (link.match(/(?:shorts\/|youtu\.be\/)([\w-]{6,})/) || [])[1];
  if (!id) throw new Error('could not read the new video link from Studio: ' + link);
  // Wait for the upload to finish before Publish is allowed.
  const done = page.locator('#done-button').first();
  for (let i = 0; i < 120 && !(await done.isEnabled().catch(() => false)); i++) await sleep(2000);
  await done.click({ timeout: 10000 });
  await sleep(6000);
  return `https://youtube.com/shorts/${id}`;
}

async function main() {
  const { browser, page } = await openStudio();
  try {
    if (cmd === 'check') { out({ ok: true, studio: page.url() }); return; }
    const src = fs.readFileSync(QUEUE, 'utf8');
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
    const row = parseRows(src).find(r => r.status === 'ready' && r.when.slice(0, 10) <= today);
    if (!row) { out({ ok: true, uploaded: null, note: 'no ready row' }); return; }
    const file = path.join(ROOT, row.clip);
    if (!fs.existsSync(file)) throw new Error('missing ' + row.clip);
    const url = await upload(page, file, row.title);
    const lines = src.split('\n');
    const c = row.line.split('|');
    c[4] = ` ${url} `; c[5] = ' live ';
    lines[row.i] = c.join('|');
    fs.writeFileSync(QUEUE, lines.join('\n'));
    out({ ok: true, uploaded: row.clip, title: row.title, url });
  } catch (e) {
    await page.screenshot({ path: path.join(ROOT, 'yt-error.png'), fullPage: true }).catch(() => {});
    throw e;
  } finally { await browser.close(); }
}

main().catch(e => { out({ ok: false, error: e.message }); process.exit(1); });
