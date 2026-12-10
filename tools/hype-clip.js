#!/usr/bin/env node
// ============================================================
//  Egg Smash Adventures — upbeat "hype" clip for X / YouTube Shorts
//  Records several short gameplay beats from this checkout (with the game's
//  own sound effects captured from WebAudio), then cuts them together with
//  ffmpeg: zoom punches, white flashes, pixel-font captions, the game's music
//  as a bed and an end card. Real drop rates; only time is sped up.
//
//  Run:  node tools/hype-clip.js [outName]      (default: hype)
//  Out:  clips/<outName>.mp4  1080x1920, ~15 s, H.264 + AAC
//  Needs: ffmpeg on PATH; Playwright's headless Chromium (npx playwright install
//         chromium) or CHROMIUM_PATH. Google Chrome does not work (wrong frame size).
// ============================================================
const { chromium } = require('playwright');
const http = require('http');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'clips');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'eba-hype-'));
const PORT = 8791;
const VIEW = { width: 360, height: 640 };
const SCALE = 3;                               // 360x640 CSS -> 1080x1920 video
const FONT = path.join(ROOT, 'tools/email-rating/PressStart2P.ttf');
const MUSIC = path.join(ROOT, 'art-masters/audio/' + (process.env.HYPE_MUSIC || 'wukong') + '.mp3'); // vary per take: mrmonkey, wukong, space, odin, princess, steampunk
const OUTNAME = process.argv[2] || 'hype';

const TYPES = { '.css': 'text/css', '.js': 'application/javascript', '.png': 'image/png', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
function serve() {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    if (!path.extname(p)) p += '.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.setHeader('Content-Type', TYPES[path.extname(f)] || 'text/html');
    if (p === '/index.html') {
      // Lay the page out at a 360px phone width but paint it on a 1080x1920
      // screen (page zoom 3), so the screencast is full resolution and fills the
      // frame. Text autosizing off, or Chrome inflates the fonts at this zoom.
      return res.end(fs.readFileSync(f, 'utf8')
        .replace(/width=device-width[^"]*/, 'width=' + VIEW.width)
        .replace('</head>', '<style>html{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important}</style></head>'));
    }
    fs.createReadStream(f).pipe(res);
  }).listen(PORT);
}

// Tee every WebAudio connection to the speakers into a MediaRecorder, so the
// clip carries the game's real hit/coin/item sounds in sync with the picture.
const AUDIO_TAP = `
(() => {
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = orig.call(this, dest, ...rest);
    try {
      if (dest instanceof AudioDestinationNode) {
        const c = this.context;
        if (!c.__tap) {
          c.__tap = c.createMediaStreamDestination();
          const rec = new MediaRecorder(c.__tap.stream, { mimeType: 'audio/webm;codecs=opus' });
          const chunks = [];
          rec.ondataavailable = e => e.data.size && chunks.push(e.data);
          window.__audio = { rec, chunks, start: Date.now() };
          rec.start(250);
        }
        orig.call(this, c.__tap);
      }
    } catch (e) {}
    return r;
  };
})();`;

async function prime(page) {
  // A silent click wakes the AudioContext before recording starts.
  await page.evaluate(() => { try { SFX.play('mult'); } catch (e) {} });
}

async function richState(page, o = {}) {
  await page.evaluate((o) => {
    try { _noSyncWarned = true; } catch (e) {}
    G.gold = 48250; G.hammers = 150; G.maxH = 150; G.starPieces = 12; G.crystalBananas = 9; G.feathers = 3;
    G.discoveredEggs = ['normal', 'runny', 'silver', 'gold', 'crystal', 'ruby', 'century'];
    G.totalEggs = 4820; G.totalItems = 63; G.totalGold = 214000; G.biggestWin = 12500; G.highestMult = 50;
    G.stagesCompleted = 9; G.collectionsCompleted = 3; G.consecutiveDays = 9; G.longestStreak = 9;
    G.beginnerBoostSeen = true; G.firstSmashAt = Date.now() - 86400000 * 30; G.firstPlayDate = Date.now() - 86400000 * 30;
    const m = G.monkeys[0];
    m.unlocked = true;
    m.stage = o.eggUnlocked ? Math.max(CONFIG.theEgg.unlockStage, 8) : Math.min(4, m.collections.length - 1);
    m.activeStage = Math.min(3, m.collections.length - 1);
    m.tiers = m.tiers.map((_, i) => (i < 3 ? 3 : i === 3 ? 2 : i === 4 ? 1 : 0));
    m.collections = m.collections.map((items, si) => items.map((_, ii) => si < 3 ? true : si === 3 ? ii < items.length - 1 : si === 4 ? ii < 2 : false));
    if (o.allMonkeys) G.monkeys.forEach(mk => { mk.unlocked = true; });
    else { if (G.monkeys[1]) G.monkeys[1].unlocked = true; if (G.monkeys[2]) G.monkeys[2].unlocked = true; }
    G.ownedHats = ['none', 'crown', 'tophat']; G.hat = 'crown';
    G.owned_spyglass = true; G.owned_luckycharm = true;
    G.multQueue = o.bigMults ? [10, 50, 5, 10, 50] : [2, 3, 5, 10];
    G._savedAt = Date.now(); G._cloudSavedAt = Date.now(); G._welcomeDone = true; G._firstRareSeen = true;
    updateResources(); renderAll();
  }, o);
}

async function hideNoise(page) {
  await page.evaluate(() => {
    if (!document.getElementById('clip-css')) {
      const st = document.createElement('style'); st.id = 'clip-css';
      st.textContent = '.overlay,#web-banner,.web-card,.referral-banner,.news-card,#news-card{display:none!important}' +
        '#hammer-row{font-size:8.5px!important;letter-spacing:-.2px}';   // refill timer otherwise ellipsizes at 360px
      document.head.appendChild(st);
    }
    for (const id of ['overlay-welcome', 'overlay-confirm']) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }
    const sp = document.getElementById('splash-screen'); if (sp) sp.style.display = 'none';
  });
}

async function tab(page, name) {
  await page.evaluate(n => { const el = document.querySelector(`[data-tab="${n}"]`); if (el) el.click(); }, name);
  await page.waitForTimeout(600);
}

async function tapEggs(page, ms, gap = 220) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const box = await page.evaluate(() => {
      const eggs = [...document.querySelectorAll('#egg-tray .egg-slot:not(.broken)')];
      const e = eggs[Math.floor(Math.random() * eggs.length)];
      if (!e) { try { newRound(); } catch (x) {} return null; }
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    if (box) await page.mouse.click(box.x, box.y);
    await page.waitForTimeout(gap);
  }
}

// Beats of the edit, in order. secs = length in the final cut; speed = playback speed.
const BEATS = [
  { name: 'rage', secs: 3.0, speed: 1.25, caption: 'TAP. CRACK.\\nREPEAT.', opts: { bigMults: true }, run: async (page, mark) => {
    await tab(page, 'play');
    await page.evaluate(() => { try { newRound(); } catch (e) {} });
    await page.waitForTimeout(600);
    mark();
    await tapEggs(page, 900, 180);
    await page.evaluate(() => { try { G.crystalBananas = 99; activateMonkeyRage(); } catch (e) {} });
    await tapEggs(page, 3200, 150);
  } },
  { name: 'worlds', secs: 3.6, speed: 1.0, caption: 'PICK YOUR\\nMONKEY', opts: { allMonkeys: true }, run: async (page, mark) => {
    await tab(page, 'play');
    await page.waitForTimeout(400);
    mark();
    const n = await page.evaluate(() => G.monkeys.length);
    for (let i = 0; i < n; i++) {
      await page.evaluate(i => { try { switchMonkey(i); } catch (e) {} }, i);
      await page.waitForTimeout(220);
      await tapEggs(page, 380, 170);
    }
  } },
  { name: 'album', secs: 2.6, speed: 1.0, caption: 'FILL THE\\nALBUM', opts: {}, run: async (page, mark) => {
    await tab(page, 'album');
    await page.waitForTimeout(500);
    // Flip through the first collections (fruits, jungle, sea, mountain, desert).
    await page.evaluate(() => { try { renderAlbumStage(0); } catch (e) {} const el = document.getElementById('album-items'); if (el) el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); });
    await page.waitForTimeout(400);
    mark();
    for (let i = 0; i < 5; i++) {
      await page.evaluate(i => { try { renderAlbumStage(i); SFX.play('item'); } catch (e) {} const el = document.getElementById('album-items'); if (el) el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); }, i);
      await page.waitForTimeout(540);
    }
  } },
  { name: 'theegg', secs: 3.2, speed: 1.15, caption: 'THIS ONE\\nFIGHTS BACK', opts: { eggUnlocked: true }, run: async (page, mark) => {
    await tab(page, 'play');
    await page.evaluate(() => { try { const st = theEggState(); st.swarm = Math.max(st.swarm || 0, 14); openTheEgg(); } catch (e) {} });
    await page.waitForTimeout(1300);
    mark();
    for (let i = 0; i < 14; i++) {
      await page.mouse.click(VIEW.width / 2 + (Math.random() * 30 - 15), VIEW.height * 0.42 + (Math.random() * 30 - 15));
      await page.waitForTimeout(260);
    }
  } },
];

async function startCast(page) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async f => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {}
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: VIEW.width * SCALE, maxHeight: VIEW.height * SCALE, everyNthFrame: 1 });
  return { frames, stop: () => cdp.send('Page.stopScreencast').catch(() => {}) };
}

function ff(args) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]); }

function caption(text, start = 0.1, top = 600) {
  // Pixel font, white with a thick dark outline, upper third; pops in after the flash.
  const lines = text.split('\\n');
  return lines.map((ln, i) => `drawtext=fontfile='${FONT}':text='${ln.replace(/'/g, "\u2019").replace(/:/g, '\\:')}':fontsize=62:fontcolor=white:borderw=8:bordercolor=0x1a0d2e:box=1:boxcolor=0x1a0d2e@0.78:boxborderw=24:x=(w-text_w)/2:y=${top}+${i}*104:alpha='if(lt(t,${start}),0,min(1,(t-${start})/0.12))'`).join(',');
}

// One beat -> seg file: speed, zoom punch, white flash, caption, its own SFX track.
function encodeBeat(beat, frames, startT, audioFile, audioStart, idx) {
  const raw = beat.secs * beat.speed;
  const dir = fs.mkdtempSync(path.join(TMP, beat.name + '-'));
  const used = frames.filter(f => f.t >= startT && f.t <= startT + raw + 0.5);
  if (used.length < 10) throw new Error(beat.name + ': only ' + used.length + ' frames');
  const list = [];
  used.forEach((f, i) => {
    const file = path.join(dir, String(i).padStart(5, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    const next = used[i + 1] ? used[i + 1].t : f.t + 1 / 30;
    list.push(`file '${file}'`, `duration ${Math.max(0.001, next - f.t).toFixed(4)}`);
  });
  list.push(`file '${path.join(dir, String(used.length - 1).padStart(5, '0') + '.jpg')}'`);
  fs.writeFileSync(path.join(dir, 'list.txt'), list.join('\n'));
  const vf = [
    `setpts=PTS/${beat.speed}`, 'fps=30',
    'scale=1080:1920:flags=lanczos',
    // zoom punch: 14% in at the cut, settling over 0.3 s
    `scale=w='trunc(1080*(1+0.14*max(0\\,1-t/0.3))/2)*2':h=-2:eval=frame:flags=bicubic`, 'crop=1080:1920',
    (idx === 0 ? 'null' : 'fade=in:st=0:d=0.1:color=white'),
    caption(beat.caption, idx === 0 ? 0 : 0.1), 'format=yuv420p',
  ].join(',');
  const out = path.join(TMP, `seg${idx}.mp4`);
  const offs = Math.max(0, startT - audioStart);
  const args = ['-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt')];
  if (audioFile) args.push('-ss', offs.toFixed(3), '-i', audioFile);
  else args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
  const af = audioFile ? `atempo=${beat.speed},aresample=48000,aformat=channel_layouts=stereo` : 'anull';
  ff([...args, '-t', String(beat.secs), '-vf', vf, '-af', af, '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', '30', '-c:a', 'aac', '-ar', '48000', '-ac', '2', out]);
  return out;
}

function endCard(secs) {
  const out = path.join(TMP, 'end.mp4');
  const icon = path.join(ROOT, 'icon-512.png');
  const t = (txt, y, size, color) => `drawtext=fontfile='${FONT}':text='${txt}':fontsize=${size}:fontcolor=${color}:borderw=6:bordercolor=0x1a0d2e:x=(w-text_w)/2:y=${y}`;
  const vf = [
    'scale=600:600:flags=neighbor',
    'pad=1080:1920:(ow-iw)/2:360:color=0x241640',
    `scale=w='trunc(1080*(1+0.08*max(0\\,1-t/0.35))/2)*2':h=-2:eval=frame`, 'crop=1080:1920',
    t('EGG SMASH', 1040, 76, '0xffd24a'), t('ADVENTURES', 1136, 76, '0xffd24a'),
    t('PLAY FREE', 1300, 56, 'white'), t('NO ADS  -  BROWSER + ANDROID', 1390, 34, '0xd8d0f0'),
    t('eggbreakeradventure.com', 1530, 38, '0x9be7ff'),
    'fade=in:st=0:d=0.1:color=white', 'format=yuv420p',
  ].join(',');
  ff(['-loop', '1', '-i', icon, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(secs), '-vf', vf,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', '30', '-c:a', 'aac', '-ar', '48000', '-ac', '2', out]);
  return out;
}

async function recordBeat(browser, beat, idx) {
  const ctx = await browser.newContext({ viewport: { width: VIEW.width * SCALE, height: VIEW.height * SCALE }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript(AUDIO_TAP);
  const page = await ctx.newPage();
  await page.route(/umami|sentry|glitchtip|supabase|facebook|googletagmanager/, r => r.abort());
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForTimeout(6000);
  await hideNoise(page);
  await richState(page, beat.opts);
  await page.evaluate(() => { try { MUSIC.stop && MUSIC.stop(); } catch (e) {} });
  await page.waitForTimeout(400);
  await hideNoise(page);
  await page.mouse.click(5, 5);
  await prime(page);
  const cast = await startCast(page);
  await page.waitForTimeout(300);
  let start = 0;
  await page.evaluate(() => { try { _logLines.length = 0; renderLog(); } catch (e) {} });
  await beat.run(page, () => { start = Date.now() / 1000; });
  await page.waitForTimeout(400);
  await cast.stop();
  const audio = await page.evaluate(async () => {
    const a = window.__audio; if (!a) return null;
    await new Promise(r => { a.rec.onstop = r; a.rec.stop(); });
    const b = new Blob(a.chunks, { type: 'audio/webm' });
    const buf = new Uint8Array(await b.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
    return { b64: btoa(s), start: a.start / 1000 };
  });
  await ctx.close();
  let audioFile = null, audioStart = 0;
  if (audio && audio.b64) {
    audioFile = path.join(TMP, `sfx-${beat.name}.webm`);
    fs.writeFileSync(audioFile, Buffer.from(audio.b64, 'base64'));
    audioStart = audio.start;
  }
  const seg = encodeBeat(beat, cast.frames, start, audioFile, audioStart, idx);
  console.log(`  ${beat.name}: ${cast.frames.length} frames, sfx ${audioFile ? 'yes' : 'no'}`);
  return seg;
}

(async () => {
  const srv = serve();
  const launch = { args: ['--autoplay-policy=no-user-gesture-required'] };
  if (process.env.CHROMIUM_PATH) launch.executablePath = process.env.CHROMIUM_PATH;
  // Needs Playwright's headless Chromium: Google Chrome's headless mode screencasts
  // its own window size instead of the emulated phone, so frames come out wrong.
  const browser = await chromium.launch(launch);
  console.log('recording hype beats');
  const segs = [];
  for (let i = 0; i < BEATS.length; i++) segs.push(await recordBeat(browser, BEATS[i], i));
  await browser.close();
  srv.close();
  segs.push(endCard(2.4));

  // Join the beats (hard cuts; the flashes do the transition work).
  const listFile = path.join(TMP, 'segs.txt');
  fs.writeFileSync(listFile, segs.map(s => `file '${s}'`).join('\n'));
  const joined = path.join(TMP, 'joined.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', joined]);
  const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', joined]).toString());

  // Music bed under the SFX, fading out at the end.
  const mStart = parseFloat(process.env.MUSIC_START || '0');
  const out = path.join(OUT, `${OUTNAME}.mp4`);
  ff(['-i', joined, '-ss', String(mStart), '-i', MUSIC,
    '-filter_complex', `[1:a]atrim=0:${dur},asetpts=PTS-STARTPTS,volume=0.55,afade=t=in:d=0.2,afade=t=out:st=${(dur - 0.9).toFixed(2)}:d=0.9[m];[0:a]volume=1.6[s];[m][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]`,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]);
  console.log(`  -> clips/${OUTNAME}.mp4  ${dur.toFixed(1)}s  ${Math.round(fs.statSync(out).size / 1024)}KB`);
  fs.rmSync(TMP, { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
