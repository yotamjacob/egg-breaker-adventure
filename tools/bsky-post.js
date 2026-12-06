#!/usr/bin/env node
// ============================================================
//  Bluesky poster for @eggsmashadv.bsky.social (runs in GitHub Actions,
//  pm-cloud xpost task). Official AT Protocol API with an app password
//  (secret BLUESKY_APP_PASSWORD, created by the owner 2026-12-06; DMs off).
//  No browser, no cookies.
//
//    node tools/bsky-post.js check      log in, upload a test image + video blob
//                                       (never attached to a post, so nothing
//                                       becomes public), print the next entry
//    node tools/bsky-post.js --dry-run  show what the next post would be
//    node tools/bsky-post.js            post the next entry and mark it
//
//  Entries come from agents/x-queue.md (shared with X): the next one is the
//  FIRST entry in file order with no `bsky:` line, whatever its X status.
//  After posting, `bsky: <url>` is added to that entry (just above `text: |`).
// ============================================================
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { parseQueue } = require('./x-post.js');

const ROOT = path.join(__dirname, '..');
const QUEUE = path.join(ROOT, 'agents/x-queue.md');
const HANDLE = 'eggsmashadv.bsky.social';
const ENTRY = 'https://bsky.social';
const VIDEO = 'https://video.bsky.app';
const TAGS = '#indiedev #gamedev';
const cmd = process.argv[2] || 'post';
const DRY = process.argv.includes('--dry-run');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = o => console.log(JSON.stringify(o));
const graphemes = s => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length;

async function xrpc(base, method, nsid, { token, query, json, body, type } = {}) {
  const u = new URL(`${base}/xrpc/${nsid}`);
  for (const [k, v] of Object.entries(query || {})) u.searchParams.set(k, v);
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (json) headers['Content-Type'] = 'application/json';
  if (type) headers['Content-Type'] = type;
  const r = await fetch(u, { method, headers, body: json ? JSON.stringify(json) : body });
  const text = await r.text();
  let data; try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { raw: text.slice(0, 300) }; }
  return { ok: r.ok, status: r.status, data };
}

async function login() {
  const pw = (process.env.BLUESKY_APP_PASSWORD || '').trim();
  if (!pw) throw new Error('BLUESKY_APP_PASSWORD is not set');
  const r = await xrpc(ENTRY, 'POST', 'com.atproto.server.createSession', { json: { identifier: HANDLE, password: pw } });
  if (!r.ok) throw new Error(`login failed HTTP ${r.status} ${r.data.error || ''} ${r.data.message || ''} (refresh the app password: bsky.app > Settings > Privacy and security > App passwords)`);
  if (r.data.active === false) throw new Error('STOP: account not active (' + (r.data.status || 'unknown') + ')');
  const pds = (r.data.didDoc?.service || []).find(s => s.id === '#atproto_pds')?.serviceEndpoint || ENTRY;
  return { did: r.data.did, jwt: r.data.accessJwt, pds, handle: r.data.handle };
}

function probe(file) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', file]).toString());
  const s = j.streams[0];
  return { width: s.width, height: s.height };
}

async function uploadImage(s, file) {
  let f = file, type = /\.png$/i.test(file) ? 'image/png' : 'image/jpeg';
  if (fs.statSync(f).size > 950000) {   // Bluesky image blobs max ~1 MB
    f = path.join(require('os').tmpdir(), 'bsky-' + path.basename(file, path.extname(file)) + '.jpg');
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', file, '-q:v', '3', f]);
    type = 'image/jpeg';
  }
  const r = await xrpc(s.pds, 'POST', 'com.atproto.repo.uploadBlob', { token: s.jwt, body: fs.readFileSync(f), type });
  if (!r.ok) throw new Error(`image upload HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
  return { $type: 'app.bsky.embed.images', images: [{ alt: 'Egg Smash Adventures gameplay screenshot', image: r.data.blob, aspectRatio: probe(file) }] };
}

async function uploadVideo(s, file) {
  // Official flow: service token for our PDS, upload to the video service, poll the job.
  const aud = 'did:web:' + new URL(s.pds).host;
  const sa = await xrpc(s.pds, 'GET', 'com.atproto.server.getServiceAuth', { token: s.jwt,
    query: { aud, lxm: 'com.atproto.repo.uploadBlob', exp: String(Math.floor(Date.now() / 1000) + 1800) } });
  if (!sa.ok) throw new Error(`video service auth HTTP ${sa.status} ${JSON.stringify(sa.data).slice(0, 200)}`);
  const up = await xrpc(VIDEO, 'POST', 'app.bsky.video.uploadVideo', { token: sa.data.token,
    query: { did: s.did, name: path.basename(file) + '-' + Date.now() + '.mp4' }, body: fs.readFileSync(file), type: 'video/mp4' });
  let job = up.data.jobStatus || up.data;
  if (!up.ok && !job.jobId) throw new Error(`video upload HTTP ${up.status} ${JSON.stringify(up.data).slice(0, 200)}`);
  for (let i = 0; i < 90 && !job.blob; i++) {
    if (job.state === 'JOB_STATE_FAILED') throw new Error('video processing failed: ' + (job.error || job.message || ''));
    await sleep(2000);
    const st = await xrpc(VIDEO, 'GET', 'app.bsky.video.getJobStatus', { query: { jobId: job.jobId } });
    if (st.ok) job = st.data.jobStatus;
  }
  if (!job.blob) throw new Error('video processing timed out (job ' + job.jobId + ', state ' + job.state + ')');
  return { $type: 'app.bsky.embed.video', video: job.blob, aspectRatio: probe(file), alt: 'Egg Smash Adventures gameplay clip' };
}

function prepare(text) {
  let t = text.replace(/utm_source=x(&|$)/g, 'utm_source=bluesky$1');
  if (!/#\w/.test(t) && graphemes(t + '\n' + TAGS) <= 300) t += '\n' + TAGS;
  if (graphemes(t) > 300) throw new Error(`text is ${graphemes(t)} graphemes > 300`);
  // Facets: links and hashtags need byte ranges to be clickable.
  const facets = [];
  const add = (re, feature) => { for (const m of t.matchAll(re)) {
    const start = Buffer.byteLength(t.slice(0, m.index)); const end = start + Buffer.byteLength(m[0]);
    facets.push({ index: { byteStart: start, byteEnd: end }, features: [feature(m[0])] }); } };
  add(/https?:\/\/[^\s]+/g, u => ({ $type: 'app.bsky.richtext.facet#link', uri: u }));
  add(/(?<![\w/])#[A-Za-z]\w*/g, h => ({ $type: 'app.bsky.richtext.facet#tag', tag: h.slice(1) }));
  return { text: t, facets };
}

function nextEntry(src) {
  const { entries } = parseQueue(src);
  const blocks = src.split(/\n(?=### )/);
  return entries.find(e => {
    const b = blocks.find(x => x.startsWith('### ' + e.id + '\n'));
    return e.text && b && !/^bsky:/m.test(b);
  });
}

function markBsky(src, id, url) {
  const re = new RegExp('(### ' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\n(?:(?!### )[\\s\\S])*?)(text: \\|)');
  if (!re.test(src)) throw new Error('could not find entry ' + id + ' to mark');
  return src.replace(re, `$1bsky: ${url}\n$2`);
}

async function alreadyPosted(s, text) {
  const r = await xrpc(s.pds, 'GET', 'app.bsky.feed.getAuthorFeed', { token: s.jwt, query: { actor: s.did, limit: '30' } });
  if (!r.ok) return null;
  const head = text.slice(0, 60);
  const hit = (r.data.feed || []).find(f => (f.post?.record?.text || '').startsWith(head));
  return hit ? `https://bsky.app/profile/${HANDLE}/post/${hit.post.uri.split('/').pop()}` : null;
}

async function main() {
  const src = fs.readFileSync(QUEUE, 'utf8');
  const e = nextEntry(src);
  if (cmd === 'check') {
    const s = await login();
    const prof = await xrpc(s.pds, 'GET', 'app.bsky.actor.getProfile', { token: s.jwt, query: { actor: s.did } });
    // Blobs that no post references are never shown and get garbage-collected.
    await uploadImage(s, path.join(ROOT, 'icon-192.png'));
    const v = await uploadVideo(s, path.join(ROOT, 'clips/theegg.mp4'));
    out({ ok: true, signedInAs: s.handle, followers: prof.data.followersCount, posts: prof.data.postsCount,
      imageUpload: 'ok', videoUpload: v.video ? 'ok' : 'no blob', next: e ? e.id : null });
    return;
  }
  if (!e) { out({ ok: true, posted: null, note: 'queue empty (every entry is on Bluesky)' }); return; }
  const p = prepare(e.text);
  if (e.media && !fs.existsSync(path.join(ROOT, e.media))) throw new Error('missing media ' + e.media);
  if (DRY) { out({ ok: true, dryRun: true, entry: e.id, media: e.media || null, graphemes: graphemes(p.text), text: p.text }); return; }
  const s = await login();
  // At most one post per Israel day (the xpost task can retry after an X bot page).
  const ilDay = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
  const feed = await xrpc(s.pds, 'GET', 'app.bsky.feed.getAuthorFeed', { token: s.jwt, query: { actor: s.did, limit: '5', filter: 'posts_no_replies' } });
  const last = (feed.data.feed || []).find(f => f.post?.author?.did === s.did);
  if (!process.argv.includes('--force') && last && ilDay(last.post.record.createdAt) === ilDay(Date.now())) {
    out({ ok: true, posted: null, note: 'already posted on Bluesky today' }); return;
  }
  const dup = await alreadyPosted(s, p.text);
  if (dup) { fs.writeFileSync(QUEUE, markBsky(src, e.id, dup)); out({ ok: true, posted: null, note: 'looks already posted', entry: e.id, url: dup }); return; }
  let embed;
  if (e.media) embed = /\.mp4$/i.test(e.media) ? await uploadVideo(s, path.join(ROOT, e.media)) : await uploadImage(s, path.join(ROOT, e.media));
  const record = { $type: 'app.bsky.feed.post', text: p.text, facets: p.facets, langs: ['en'], createdAt: new Date().toISOString() };
  if (embed) record.embed = embed;
  const r = await xrpc(s.pds, 'POST', 'com.atproto.repo.createRecord', { token: s.jwt, json: { repo: s.did, collection: 'app.bsky.feed.post', record } });
  if (!r.ok) throw new Error(`createRecord HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
  const url = `https://bsky.app/profile/${HANDLE}/post/${r.data.uri.split('/').pop()}`;
  fs.writeFileSync(QUEUE, markBsky(src, e.id, url));
  out({ ok: true, posted: e.id, url, media: e.media || null, text: p.text });
}

main().catch(err => { out({ ok: false, error: err.message }); process.exit(1); });
