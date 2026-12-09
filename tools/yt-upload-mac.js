#!/usr/bin/env node
// ============================================================
//  Mac YouTube Shorts uploader for the Egg Smash Adventures channel.
//  Replaced the cloud route (tools/yt-upload.js) on 2026-12-09: from GitHub's
//  runners Studio stops every upload at "Verify it's you", even with fresh
//  YT_COOKIES. From the Mac, signed in once in a real Chrome profile, it does not.
//
//  The signed-in profile lives OUTSIDE the repo in ~/.egg-smash/yt-chrome-profile.
//  It opens a visible Chrome window (headless is what Google distrusts).
//
//    node tools/yt-upload-mac.js login   owner signs in (waits up to 10 min); run once,
//                                        and again whenever check/upload says "sign in"
//    node tools/yt-upload-mac.js check   confirm Studio opens on the game channel
//    node tools/yt-upload-mac.js         upload the first `ready` row of agents/yt-queue.md
//                                        due today or earlier, publish it Public now
//
//  yt-queue.md row format: | clips/x.mp4 | Title | 2026-12-09 17:00 | - | ready |
//  On success the row becomes: | ... | https://youtube.com/shorts/<id> | live |
//  On failure a screenshot goes to ~/.egg-smash/yt-error.png.
// ============================================================
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const QUEUE = path.join(ROOT, 'agents/yt-queue.md');
const HOME_DIR = path.join(os.homedir(), '.egg-smash');
const PROFILE = path.join(HOME_DIR, 'yt-chrome-profile');
const CHANNEL = 'UCdA6msDaRQkqxuHLCWwUXnQ';
const STUDIO = `https://studio.youtube.com/channel/${CHANNEL}`;
const DESCRIPTION = 'Free egg-smashing collection game. No ads. Play in your browser: https://www.eggbreakeradventure.com/?utm_source=youtube&utm_medium=shorts\n' +
  'Android: https://play.google.com/store/apps/details?id=com.eggbreakeradventures.app\n#shorts #indiegame #mobilegame #pixelart';
const cmd = process.argv[2] || 'upload';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = o => console.log(JSON.stringify(o));

async function signedIn(page) {
  return page.url().includes(`studio.youtube.com/channel/${CHANNEL}`) &&
    (await page.locator('#upload-icon, ytcp-button#create-icon').count().catch(() => 0)) > 0;
}

// Wait until Studio shows the game channel; `ms` is how long to give the owner.
async function waitSignedIn(page, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await signedIn(page)) return true; await sleep(3000); }
  return signedIn(page);
}

// Click; if a dialog (e.g. "Verify it's you") covers it, keep trying for `ms`.
async function clickWhenFree(loc, what, ms) {
  const end = Date.now() + ms;
  for (;;) {
    try { await loc.click({ timeout: 8000 }); return; } catch (e) {
      if (Date.now() > end) throw new Error(`${what} stayed blocked (a Studio dialog such as "Verify it's you"?): ${e.message.split('\n')[0]}`);
      await sleep(4000);
    }
  }
}

function parseRows(src) {
  return src.split('\n').map((line, i) => {
    const c = line.split('|').map(s => s.trim());
    if (c.length < 7 || !/^clips\/[\w.-]+\.mp4$/.test(c[1])) return null;
    return { i, line, clip: c[1], title: c[2], when: c[3], url: c[4], status: c[5] };
  }).filter(Boolean);
}

async function upload(page, file, title) {
  const wait = 3 * 60 * 1000;
  await page.goto(`${STUDIO}/videos/upload?d=ud`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: 'attached', timeout: 60000 });
  await input.setInputFiles(file);
  const titleBox = page.locator('#title-textarea #textbox').first();
  await titleBox.waitFor({ timeout: 120000 });
  await sleep(2000);
  await clickWhenFree(titleBox, 'title box', wait);
  await page.keyboard.press('Meta+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type(title, { delay: 20 });
  await clickWhenFree(page.locator('#description-textarea #textbox').first(), 'description box', wait);
  await page.keyboard.type(DESCRIPTION, { delay: 5 });
  await clickWhenFree(page.locator('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]').first(), 'not-made-for-kids', wait);
  // Details -> Video elements -> Checks -> Visibility
  for (let i = 0; i < 3; i++) { await clickWhenFree(page.locator('#next-button').first(), 'next', wait); await sleep(2500); }
  await clickWhenFree(page.locator('tp-yt-paper-radio-button[name="PUBLIC"]').first(), 'public', wait);
  await sleep(1500);
  const link = await page.locator('a[href*="youtube.com/shorts/"], a[href*="youtu.be/"]').first().getAttribute('href', { timeout: 120000 });
  const id = (link.match(/(?:shorts\/|youtu\.be\/)([\w-]{6,})/) || [])[1];
  if (!id) throw new Error('could not read the new video link from Studio: ' + link);
  // Wait for the upload to finish before Publish is allowed.
  const done = page.locator('#done-button').first();
  for (let i = 0; i < 180 && !(await done.isEnabled().catch(() => false)); i++) await sleep(2000);
  await clickWhenFree(done, 'publish', wait);
  await sleep(8000);
  return `https://youtube.com/shorts/${id}`;
}

async function main() {
  fs.mkdirSync(HOME_DIR, { recursive: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome', headless: false, viewport: null, locale: 'en-US',
    ignoreDefaultArgs: ['--enable-automation'], args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  try {
    await page.goto(STUDIO, { waitUntil: 'domcontentloaded', timeout: 90000 });
    if (cmd === 'login') {
      console.log('Sign in with yotameggbreaker@gmail.com in the Chrome window and pick the Egg Smash Adventures channel if asked. Waiting up to 10 minutes...');
      if (!(await waitSignedIn(page, 10 * 60 * 1000))) throw new Error('sign-in not detected in 10 minutes');
      out({ ok: true, login: 'saved in ' + PROFILE });
      return;
    }
    if (!(await waitSignedIn(page, 20000))) {
      throw new Error('STOP: not signed in to Studio on the game channel. On the Mac run `node tools/yt-upload-mac.js login` in ~/egg-breaker-adventure and sign in with the game Google account.');
    }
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
    await page.screenshot({ path: path.join(HOME_DIR, 'yt-error.png'), fullPage: true }).catch(() => {});
    throw e;
  } finally { await ctx.close(); }
}

main().catch(e => { out({ ok: false, error: e.message, screenshot: path.join(HOME_DIR, 'yt-error.png') }); process.exit(1); });
