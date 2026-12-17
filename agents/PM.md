# PM brain: Egg Smash Adventures
Read this first in every session and scheduled run; update it last. Keep it under ~120 lines:
replace stale lines instead of appending. History lives in git, durable lessons in LEARNINGS.md,
rules and architecture in CLAUDE.md. Since 2026-11-29 the PM runs from a NEW Claude account on the
owner's Mac (Claude Desktop); there are no server-side memory notes any more: this file IS the state.

## Mandate (owner, 2026-11-26)
- Claude = PM. Goals: discoverability + higher Play score. Revenue not a goal.
- Merge to main allowed when tests + CI are green. Gameplay/economy/UI changes: propose in chat first (no e-mail since 2026-12-08; agents/inbox.md + egg-smash-inbox).
- Android build: owner builds on the Mac, max once a week, on request.
- Reports go to the owner's Claude chat, never e-mail (owner 2026-12-08): cloud runs append to agents/inbox.md, the Desktop task egg-smash-inbox posts them. Every reply ends "Current version: X.Y.Z". Never burn the usage limit; pause and report if close.
- Blocked by missing access: tell the owner the exact switch to grant it, not a manual chore.
- Owner prefers step-by-step, one step per message, and ready-to-paste Claude Desktop prompts for browser chores.
- Free only. No paid APIs (X API rejected 2026-11-27).
- Log progress, decisions and ideas in this file and LEARNINGS.md as you go, so a fresh session can resume (owner, 2026-11-29).

## Scheduled tasks: GitHub Actions workflow pm-cloud.yml (cloud, no Mac needed; since 2026-11-29)
Claude Code runs each task in Actions with the owner's subscription token (secret CLAUDE_CODE_OAUTH_TOKEN), the
Composio MCP (secret COMPOSIO_CONSUMER_KEY) and the repo GITHUB_TOKEN. Mintly-style browser posting for X and
YouTube Studio with saved logins (secrets X_COOKIES, YT_COOKIES from `node tools/save-login.js x|youtube` on the Mac).
| Task | When (Israel) | Prompt |
|---|---|---|
| monday | Mon from 07:02 | agents/routine-monday.txt |
| thursday | Thu from 08:02 | agents/routine-thursday.txt |
| xpost | Tue + Fri 16:02-22:59 | agents/routine-x-cloud.txt (tools/x-post.js) |
| youtube | Sun + Wed 17:00, ON THE MAC since 2026-12-09 | Desktop task egg-smash-youtube: agents/routine-youtube-mac.txt (tools/yt-upload-mac.js). Cloud task youtube = manual only |
CLOCK (2026-11-30): GitHub cron here runs 8-12 h late or not at all, so the real trigger is .github/workflows/pm-clock.yml: a self-renewing run (~5h45m each, then dispatches the next) that dispatches pm-cloud task=auto at :02 Israel of every hour a task can be due. No PAT, no outside service; its own cron (every 3 h, late) restarts a broken chain. task=auto runs the first due task not yet tried today; each task is tried once per Israel day (cloud-runs.log gets ok|fail). GitHub crons (5 a day, task=auto) stay as a backup. If runs stop: Actions > PM clock should always show one run in progress; if not, Run workflow on it.
Manual run: Actions > PM cloud > Run workflow (task, force). Task `check` posts nothing: X + YouTube logins and Claude/Composio (all OK 2026-11-29 18:55 UTC). First real runs: monday 2026-11-30, xpost 2026-12-01 (hype clip), thursday 2026-12-03, youtube 2026-12-09 (hype Short). Claude-cloud routines on claude.ai can't be used (network
blocks YouTube Studio, Composio, the site; can't push to this repo; see LEARNINGS).
Mac Desktop tasks egg-smash-monday, egg-smash-thursday, egg-smash-x-post: DISABLED 2026-11-29 (fallback only; re-enable in Claude Desktop > Scheduled if the cloud breaks).
pm-cloud has run each task once successfully. First scheduled monday run OK 2026-11-30 but GitHub fired it 12 h late (17:23 UTC), hence pm-clock.

## Access map (Composio: always pass the account id; game properties only)
- GitHub: personal account only. GIT_ASKPASS=.git/askpass.sh (untracked; prints `gh auth token --user yotamjacob`), GH_TOKEN="$(gh auth token --user yotamjacob)". The active gh login and ssh key are the owner's WORK account: never use them here. OK
- Gmail (game mailbox; no longer sends reports since 2026-12-08): gmail_teng-teston. OK 2026-11-29
- YouTube channel UCdA6msDaRQkqxuHLCWwUXnQ: youtube_crone-longly. OK 2026-11-29
- Search Console sc-domain:eggbreakeradventure.com: google_search_console_aporia-lamina (shared login, owner-approved, read the game property only). OK
- Bing https://eggbreakeradventure.com/: bing_webmaster_tools_ondy-scrank (same rule). OK
- Google Ads customer 2415992841: googleads_tuik-ricrac (same rule; other customers are not the game's). Read-only. OK
- Play reviews/replies/vitals: workflow play-console.yml (secret PLAY_SERVICE_ACCOUNT_JSON). OK
- Play listing rating/installs: free curl of the public Play page (no paid scraper). OK
- X @EggSmashAdv: cloud via tools/x-post.js + X_COOKIES (Mintly pattern; Mintly got 2 locks in 4 days, so 2 posts/week, no engagement, stop at first warning). Mac/Chrome route is fallback.
- Umami: share URL https://cloud.umami.is/share/IdKTt1MwfKtK4y0W (public, read-only). Run `UMAMI_SHARE_URL=<it> node tools/umami-funnel.js --days 7`. OK
- GlitchTip: no token. NOT STARTED
- Remote Control to owner's Mac: refuses all folders, cause unknown. DEAD END, don't retry

## Current state (2026-12-17)
- Play DSA trader status declared 2026-11-27 (account level, public contact email = the game mailbox).
- Live version 3.12.18 (thursday 2026-12-17: NEW page /egg-smashing-game for Bing's recurring 'egg smashing game' cluster; FAQ schema; in Keep reading of 4 pages, sitemap, llms.txt; Bing submitted). December's new page is used. Measure its impressions from ~Dec 28. 3.12.17 = what-happened how-to + FAQ. CI green, 241 tests pass.
- SHIPPED v3.12.15 (thursday 2026-12-03): /what-happened-to-egg-breaker title "Egg Breaker Facebook Game: What Happened, and Where to Play Now", H1 + meta + llms.txt. Target "egg breaker facebook game" (30d: that page pos 5.9, 10 impr, 0 clicks; the only query with data). Measure CTR from ~Dec 10.
- GSC 2026-12-17: 9/10 sitemap URLs indexed (new page not yet inspected); guide still "crawled, not indexed" (last crawl Aug 20). GSC 30d: 'egg breaker facebook game' /what-happened 30 impr pos 6.3, 0 clicks.
- X queue 2026-12-17: theegg, hype3, monkey tip, hype4 (clips/hype-2026-12-17.mp4, space music), Black-egg question. YT: Dec 16 live (wB-F9dmUvXs); ready Dec 20 combo-2026-12-10, Dec 23 hype-2026-12-17, Dec 27 theegg-2026-12-17.
- Play 2026-12-14: SCORE SHOWN 3.8 stars / 14 ratings, 1K+ downloads; no written reviews Dec 7-14 (all older answered). Vitals: no data yet.
- Review prompt now asks at stages 2/6/12 (>=21 days apart). Ships to Android users via the web bundle, no build needed.
- Search wk Dec 6-12: Google 17 impr / 1 click (prev 27/1), pos 8.4; 'egg breaker facebook game' 12 impr pos 6.5, 0 clicks. Bing 22 impr / 0 clicks (prev 32/2), top 'egg breaker game'. Re-check that query's CTR Dec 21 before retitling.
- SHIPPED v3.12.14 (2026-12-01, owner yes): /play-egg-breaker-online title "Egg Breaker Game: Play Free Online, No Download or Login" (+ meta/OG; 'Facebook' kept out of the title) and a first-tap 'TAP!' pointer for new players. Measure: GSC CTR on that page from ~Dec 8; Umami first-smash/game-started (was 60%) on the Dec 7 report.
- Discovery shipped: llms.txt, guide FAQ + FAQPage schema, IndexNow on push, noindex on vercel.app host.
- X strategy: agents/x-strategy.md. Reports go to agents/inbox.md, posted in the owner's chat by the Desktop task egg-smash-inbox (no e-mail since 2026-12-08).
- X: first post live 2026-11-27 (entry -01). Pause lifted 2026-11-27 (upsell, not a challenge). 2026-11-29: Composio browser_use connection vanished; owner asked to reconnect + confirm the profile id.
- Ads Dec 7-13: 35.16 ILS, 50 installs, CPI 0.70 (prev 0.80). Under 1 ILS, so the budget-raise proposal (5 -> 8 ILS/day) went to the owner Dec 14.
- Ads: access FIXED 2026-12-01 (no owner action needed; yotamjacob@gmail.com is a direct Admin). Read via COMPOSIO_PROXY_EXECUTE v23 googleAds:search, no login-customer-id (routine-monday.txt has the call). Nov 27-30: 5 ILS/day budget fully spent, 7/13/9/9 installs at 1.46/0.43/0.54/0.51 ILS each. Target CPA 1 ILS serves fine.
- Ads: App campaign "ESA Installs Tier1", 153 installs Oct 28-Nov 2 at ~0.49 ILS each (15/day). Paused Nov 2-26, back on at 5 ILS/day. Target CPA lowered 8 -> 1 ILS on 2026-11-27 at the owner's request; never change budget/bids unasked.
- Beginner boost shipped 3.12.11: 12 s refill until 3 stages or 72 h. Watch reviews and first-break/stage-complete rates for 2 weeks.
- Umami 7d to 2026-12-14: 109 visitors (prev 97); new players Dec 9-14: 36 starts, 35 first-smash (97%), first-break 97% of smashers. Activation solved; next: day-1 return line (newPlayer=no) in umami-funnel.js.

## Proposals awaiting the owner (present these in chat; apply only after an explicit yes)
- 2026-12-14: Ads daily budget 5 -> 8 ILS, Target CPA stays 1 ILS (CPI 0.70 week to Dec 13).

## Backlog (top = next)
- 2026-12-08 NO MORE E-MAIL (owner): cloud routines append to agents/inbox.md. Delivery to chat = Desktop scheduled task egg-smash-inbox (daily 10:07 Mac time), prompt in agents/routine-inbox.txt. Created 2026-12-08 (Auto mode; runs while the app is open, else on next launch).
- 2026-12-06 BLUESKY LIVE: @eggsmashadv.bsky.social, tools/bsky-post.js in the Tue/Fri xpost task (posts the first x-queue entry without a `bsky:` line, once per Israel day). Cloud check OK incl. image + video upload (email confirmed by owner). First post Tue 2026-12-08.
- 2026-12-06 X RELIABILITY: X's bot-protection page hit GitHub runners on Dec 1 (check), Dec 4 (real slot, skipped) and twice on Dec 6 (checks). Skips now retry hourly x3. Do NOT try to disguise the browser to get past it (declined 2026-12-06: that is bot-detection evasion). If Dec 8 + Dec 11 slots also fail, present the owner with options in chat (e.g. X's official API if a free/cheap tier allows posting, or posting X by hand from the queue).
- DONE 2026-12-04: Play full description updated (400 items, THE EGG section), committed via play-console.yml listing-update after the owner granted Manage store presence (+ policy declarations, bundled). Same day, owner yes: album store screenshot re-rendered with "400 items" and all 5 phone shots replaced in order (play-console.yml mode=screenshots); Ads headline "353 Items to Collect" -> "400 Items to Collect" on ad 824899993392 (ads:mutate via Composio proxy, approved). Ads description "Get paid to smash eggs" -> "Earn gold and rare prizes with every smash" (owner yes 2026-12-04; read like real money).
00. 2026-11-29 MIGRATION DONE: PM runs in GitHub Actions (pm-cloud.yml), secrets set by owner, check task green. Watch the first real run of each task (dates in the Scheduled tasks section) and fix anything it trips on.
0. X RESUMED 2026-11-29 via Claude in Chrome (egg-smash-x-post, Tue+Fri 16:00, first run 2026-12-01). POSTING ONLY: automated follows/likes are off (X automation rules, 3-day-old account); propose engagement to the owner after ~4 weeks of clean posting. X scheduler had 0 scheduled posts on 2026-11-29, so the 4 queued drafts are unposted. Thursday task queues 2/week.
1. Ads at Target CPA 1 ILS: ~7 installs/day at 0.70 ILS week to Dec 13 (budget-capped 5 ILS/day). Raise proposed Dec 14; apply only on the owner's yes.
2. YouTube Shorts: Composio API upload FAILED 2026-11-29 (YouTube deleted the test upload within a minute; see LEARNINGS). Next route: YouTube Studio through Claude in Chrome (owner to confirm the "Egg Smash" Chrome profile is signed into the game Google account). Scheduled: combo 12-02, theegg 12-06; smash live 11-29. Hype clip still to upload. TikTok skipped by owner.
2b. Hype clips APPROVED 2026-11-29: tools/hype-clip.js (rage, 6 worlds, album, The Egg; game SFX + Mr. Monkey theme; pixel captions; end card) -> clips/hype.mp4. Queued as X post 2026-11-29-03 (first in line, Dec 1). Mix: ~1 hype/week + casual; Thursday task renders fresh takes. Also use as a YouTube Short in the next batch.
3. Guide page indexing: still not indexed 2026-12-17 (last crawl Aug 20). December's new page went to /egg-smashing-game (stronger query data). January: split a guide topic into its own page, or trim the guide's overlap with the new page.
- SECURITY 2026-12-01: keystore password removed from public CLAUDE.md (still in git history). Owner changed the X password 2026-12-01; cloud X session (X_COOKIES) still valid after it (check run 46683205278). Optional cleanup: rotate the keystore password (keytool -storepasswd / -keypasswd).
