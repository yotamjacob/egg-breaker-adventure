#!/usr/bin/env node
// ============================================================
//  Cloud X poster for @EggSmashAdv (runs in GitHub Actions, no Mac needed).
//  Modeled on the Mintly ops poster: headless Chromium signed in with the
//  X_COOKIES secret (base64 JSON of the x.com cookies, written by
//  tools/save-login.js). Never logs in with a password.
//
//    node tools/x-post.js            post the first `status: queued` entry of agents/x-queue.md
//    node tools/x-post.js --dry-run  compose everything (text + media) and close without posting
//    node tools/x-post.js check      confirm the cookies still sign in as @EggSmashAdv
//
//  Media: the entry's `media:` path is read from this checkout (shots/, clips/).
//  The post URL comes from X's own CreateTweet response, not the profile timeline
//  (the timeline lags; see agents/LEARNINGS.md).
//  Prints one JSON line; exit code 1 on failure (a screenshot goes to xpost-error.png).
// ============================================================
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const QUEUE = path.join(ROOT, 'agents/x-queue.md');
const HANDLE = 'EggSmashAdv';
const args = process.argv.slice(2);
const cmd = args[0] && !args[0].startsWith('--') ? args[0] : 'post';
const dryRun = args.includes('--dry-run');

const sleep = ms => new Promise(r => setTimeout(r, ms));
const jitter = (a, b) => sleep(a + Math.random() * (b - a));
const norm = s => s.replace(/\s+/g, ' ').trim();
const out = o => console.log(JSON.stringify(o));
const ilDate = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });

function loadCookies() {
  const raw = (process.env.X_COOKIES || '').trim();
  if (!raw) throw new Error('X_COOKIES is not set');
  let list;
  try { list = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); } catch { list = JSON.parse(raw); }
  return list.map(c => {
    const o = { name: c.name, value: c.value, domain: c.domain, path: c.path || '/', secure: !!c.secure, httpOnly: !!c.httpOnly };
    if (c.expires && c.expires > 0) o.expires = c.expires;
    if (['Strict', 'Lax', 'None'].includes(c.sameSite)) o.sameSite = c.sameSite;
    return o;
  });
}

async function openX() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 }, locale: 'en-US', timezoneId: 'Asia/Jerusalem',
    // One fixed desktop identity every run (Mintly lesson: keep the session looking stable).
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
  });
  await ctx.addCookies(loadCookies());
  return { browser, page: await ctx.newPage() };
}

// Stop signals (agents/routine-x-local.txt): anything that is not the normal app.
// X sometimes serves a bot-protection interstitial ("Just a moment... Performing security
// verification") to datacenter IPs such as GitHub runners. It is not a login or account
// problem, so it must never raise STOP (that pauses X for a week). Reload a few times;
// if it stays, throw BOTCHECK: the routine skips this slot without touching the login.
async function passBotCheck(page) {
  const challenged = async () => /just a moment/i.test(await page.title().catch(() => '')) ||
    /performing security verification/i.test((await page.locator('body').innerText().catch(() => '')).slice(0, 600));
  for (let i = 0; i < 4 && await challenged(); i++) {
    await sleep(15000);
    if (await challenged()) await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(5000);
  }
  if (await challenged()) throw new Error('BOTCHECK: X showed its bot-protection page to this runner (not a login problem); skip this slot');
}

async function assertLoggedIn(page) {
  await passBotCheck(page);
  if (/\/login|\/i\/flow\/|account\/access|\/locked/.test(page.url())) throw new Error('STOP: X shows ' + page.url() + ' (logged out, locked or a challenge)');
  // The sidebar's own Profile link. X's Dec 2026 redesign dropped its data-testid
  // (tools/save-login.js, 999af76), so accept either the old testid or aria-label "Profile".
  let href = null;
  for (let i = 0; i < 20 && !href; i++) {
    href = await page.evaluate(() => {
      const a = [...document.querySelectorAll('a[href]')].find(a =>
        a.matches('[data-testid="AppTabBar_Profile_Link"]') || (a.getAttribute('aria-label') || '').trim().toLowerCase() === 'profile');
      return a ? a.getAttribute('href') : null;
    }).catch(() => null);
    if (!href) await sleep(1000);
  }
  if (!href || href.toLowerCase() !== `/${HANDLE.toLowerCase()}`) throw new Error(`STOP: not signed in as @${HANDLE} (profile link: ${href}); X may want a verification`);
  const body = (await page.locator('body').innerText().catch(() => '')).slice(0, 4000);
  if (/unusual activity|suspicious|verify your identity|rate limit|temporarily (locked|restricted)|are you a robot/i.test(body)) throw new Error('STOP: X warning on page: ' + body.match(/.{0,80}(unusual activity|suspicious|verify your identity|rate limit|temporarily (locked|restricted)|are you a robot).{0,80}/i)[0]);
}

function createdTweetId(page) {
  const p = page.waitForResponse(r => r.url().includes('/CreateTweet') && r.request().method() === 'POST', { timeout: 120000 })
    .then(async r => {
      const j = await r.json();
      const id = j?.data?.create_tweet?.tweet_results?.result?.rest_id;
      if (!id) throw new Error('CreateTweet answered without a post id: ' + JSON.stringify(j?.errors ?? j).slice(0, 300));
      return id;
    });
  p.catch(() => {});
  return p;
}

// ---- agents/x-queue.md ------------------------------------------------------
// ### <id>\nstatus: queued\nmedia: clips/x.mp4\ntext: |\n  line\n  line
function parseQueue(src) {
  const parts = src.split(/\n(?=### )/);
  const entries = [];
  parts.forEach((block, i) => {
    const m = block.match(/^### (\S+)/);
    if (!m) return;
    const field = k => (block.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')) || [])[1]?.trim();
    const tm = block.match(/^text: \|\n((?:  .*(?:\n|$))+)/m);
    const text = tm ? tm[1].split('\n').filter(l => l.startsWith('  ')).map(l => l.slice(2)).join('\n').trim() : null;
    entries.push({ id: m[1], index: i, status: field('status'), media: field('media'), text });
  });
  return { parts, entries };
}

function markPosted(src, id, url) {
  const re = new RegExp('(### ' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\n)status: queued\\n');
  if (!re.test(src)) throw new Error('could not find queued entry ' + id + ' to mark posted');
  return src.replace(re, `$1status: posted\nposted: ${ilDate()}\nurl: ${url}\n`);
}

async function compose(page, text, media) {
  await page.goto('https://x.com/compose/post', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const box = page.locator('[role="dialog"] [data-testid="tweetTextarea_0"]').first();
  await box.waitFor({ timeout: 30000 });
  await assertLoggedIn(page);
  if (await page.locator('#layers [role="menuitem"]').first().isVisible().catch(() => false)) await page.keyboard.press('Escape');
  await box.click();
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (i) await page.keyboard.press('Enter');
    await page.keyboard.type(lines[i], { delay: 25 + Math.random() * 30 });
    if (await page.locator('[role="listbox"]').first().isVisible().catch(() => false)) await page.keyboard.press('Escape');
  }
  await jitter(800, 1500);
  if (!(await box.isVisible())) throw new Error('composer closed while typing');
  const btn = page.locator('[role="dialog"] [data-testid="tweetButton"]').first();
  if (media) {
    await page.locator('[role="dialog"] input[data-testid="fileInput"]').first().setInputFiles(media);
    await sleep(3000);
    let ready = false;
    for (let i = 0; i < 180 && !ready; i++) {
      ready = (await page.locator('[role="dialog"] video, [role="dialog"] [data-testid="attachments"] img').count()) > 0 && await btn.isEnabled().catch(() => false);
      if (!ready) await sleep(1000);
    }
    if (!ready) throw new Error('media did not finish uploading');
    if (/\.(mp4|mov|webm)$/i.test(media)) await page.getByText(/: Ready$/).first().waitFor({ timeout: 180000 }).catch(() => { throw new Error('video never showed Ready'); });
    await sleep(4000);
  }
  if (norm(await box.innerText()) !== norm(text)) throw new Error('typed text does not match the queue text');
  if (!(await btn.isEnabled())) throw new Error('post button is disabled');
  return btn;
}

async function alreadyPosted(page, text) {
  // Never post twice: compare with the newest posts found by search (the profile timeline lags).
  await page.goto(`https://x.com/search?q=from%3A${HANDLE}&f=live`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(6000);
  await assertLoggedIn(page);
  const texts = await page.locator('article [data-testid="tweetText"]').allInnerTexts().catch(() => []);
  const first = norm(text.split('\n')[0]);
  return texts.some(t => norm(t).startsWith(first));
}

async function main() {
  if (cmd === 'check') {
    const { browser, page } = await openX();
    try {
      await page.goto('https://x.com/home', { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.locator('[data-testid="AppTabBar_Profile_Link"], a[aria-label="Profile"], [data-testid="loginButton"], input[name="text"]').first().waitFor({ timeout: 30000 }).catch(() => {});
      try { await assertLoggedIn(page); }
      catch (e) {
        await page.screenshot({ path: path.join(ROOT, 'xpost-error.png') }).catch(() => {});
        const body = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
        throw new Error(e.message + ' | url ' + page.url() + ' | title ' + (await page.title().catch(() => '')) + ' | page: ' + body);
      }
      // Composer reachable with the selectors compose() uses (opens it, types nothing, posts nothing).
      await page.goto('https://x.com/compose/post', { waitUntil: 'domcontentloaded', timeout: 60000 });
      const composer = await page.locator('[role="dialog"] [data-testid="tweetTextarea_0"]').first().waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
      const postBtn = composer && await page.locator('[role="dialog"] [data-testid="tweetButton"]').count() > 0;
      if (!composer || !postBtn) {
        await page.screenshot({ path: path.join(ROOT, 'xpost-error.png') }).catch(() => {});
        throw new Error('composer layout changed: textarea ' + composer + ', post button ' + postBtn + ' (update the selectors in compose())');
      }
      out({ ok: true, signedInAs: HANDLE, composer: 'ok' });
    } finally { await browser.close(); }
    return;
  }

  const src = fs.readFileSync(QUEUE, 'utf8');
  const next = parseQueue(src).entries.find(e => e.status === 'queued');
  if (!next) { out({ ok: true, posted: null, note: 'queue empty' }); return; }
  if (!next.text) throw new Error(`entry ${next.id} has no text`);
  if (next.text.length > 280) throw new Error(`entry ${next.id} is ${next.text.length} chars`);
  const media = next.media ? path.join(ROOT, next.media) : null;
  if (media && !fs.existsSync(media)) throw new Error(`entry ${next.id}: media ${next.media} is missing`);

  const { browser, page } = await openX();
  try {
    if (await alreadyPosted(page, next.text)) {
      out({ ok: false, error: `entry ${next.id} looks already posted (found on the profile); not posting twice`, id: next.id });
      process.exitCode = 1; return;
    }
    const btn = await compose(page, next.text, media);
    if (dryRun) { out({ ok: true, dryRun: true, wouldPost: next.id, media: next.media || null }); return; }
    const created = createdTweetId(page);
    await btn.click();
    const url = `https://x.com/${HANDLE}/status/${await created}`;
    fs.writeFileSync(QUEUE, markPosted(src, next.id, url));
    out({ ok: true, posted: next.id, url, text: next.text, media: next.media || null });
  } catch (e) {
    await page.screenshot({ path: path.join(ROOT, 'xpost-error.png') }).catch(() => {});
    throw e;
  } finally { await browser.close(); }
}

if (require.main === module) main().catch(e => { out({ ok: false, error: e.message }); process.exit(1); });
module.exports = { parseQueue, markPosted };
