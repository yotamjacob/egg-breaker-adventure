#!/usr/bin/env node
// ============================================================
//  One-time (and refresh) login capture for the cloud jobs.
//  Opens a real Chrome window; YOU sign in (Claude never sees the password).
//  When the sign-in is detected, the session cookies go straight into a
//  GitHub Actions secret of yotamjacob/egg-breaker-adventure via `gh`
//  (personal account), never printed or written to the repo.
//
//    node tools/save-login.js x         -> secret X_COOKIES  (sign in as @EggSmashAdv)
//    node tools/save-login.js youtube   -> secret YT_COOKIES (sign in as yotameggbreaker@gmail.com)
//
//  Run it again whenever a cloud job reports "STOP: ... logged out".
// ============================================================
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REPO = 'yotamjacob/egg-breaker-adventure';
const SITES = {
  x: {
    secret: 'X_COOKIES', start: 'https://x.com/login', domains: /(^|\.)x\.com$|(^|\.)twitter\.com$/,
    // Signed in as @EggSmashAdv: the sidebar's own "Profile" link points at /EggSmashAdv.
    // X's Dec 2026 redesign dropped the data-testids and moved the sidebar out of <header>,
    // so match the link by its href and its "Profile" label anywhere on the page.
    done: async page => page.evaluate(() =>
      [...document.querySelectorAll('a[href]')].some(a =>
        (a.getAttribute('href') || '').toLowerCase() === '/eggsmashadv' &&
        (a.matches('[data-testid="AppTabBar_Profile_Link"]') || (a.getAttribute('aria-label') || '').trim().toLowerCase() === 'profile'))
    ).catch(() => false),
    hint: 'Sign in to X as @EggSmashAdv in the window that opened.',
  },
  youtube: {
    secret: 'YT_COOKIES', start: 'https://studio.youtube.com/channel/UCdA6msDaRQkqxuHLCWwUXnQ', domains: /(^|\.)google\.com$|(^|\.)youtube\.com$/,
    done: async page => /studio\.youtube\.com\/channel\/UCdA6msDaRQkqxuHLCWwUXnQ/.test(page.url()) &&
      (await page.locator('#upload-icon, ytcp-button#create-icon').count().catch(() => 0)) > 0,
    hint: 'Sign in with yotameggbreaker@gmail.com in the window that opened, and pick the Egg Smash Adventures channel if asked.',
  },
};

(async () => {
  const site = SITES[process.argv[2]];
  if (!site) { console.log('usage: node tools/save-login.js x|youtube'); process.exit(2); }
  const token = execFileSync('gh', ['auth', 'token', '--user', 'yotamjacob']).toString().trim();
  // LOGIN_DIR reuses the Chrome profile of an earlier run that timed out, so you need not sign in again.
  const dir = process.env.LOGIN_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'eba-login-'));
  // Real Chrome, no automation banner flags, so Google and X treat it like a normal browser.
  const ctx = await chromium.launchPersistentContext(dir, {
    channel: 'chrome', headless: false, viewport: null,
    ignoreDefaultArgs: ['--enable-automation'], args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(site.start);
  console.log(site.hint + ' Waiting up to 10 minutes...');
  const end = Date.now() + 10 * 60 * 1000;
  let ok = false;
  while (Date.now() < end && !ok) {
    await page.waitForTimeout(3000);
    try { ok = await site.done(page); } catch (e) {}
  }
  if (!ok) { console.log('Sign-in not detected in time; nothing saved.'); await ctx.close(); process.exit(1); }
  await page.waitForTimeout(4000);   // let the last cookies settle
  const cookies = (await ctx.cookies()).filter(c => site.domains.test(c.domain.replace(/^\./, '')));
  const value = Buffer.from(JSON.stringify(cookies)).toString('base64');
  execFileSync('gh', ['secret', 'set', site.secret, '-R', REPO], { input: value, env: { ...process.env, GH_TOKEN: token } });
  console.log(`Saved ${cookies.length} cookies to the GitHub secret ${site.secret}. The window closes now.`);
  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
})().catch(e => { console.error('save-login failed:', e.message); process.exit(1); });
