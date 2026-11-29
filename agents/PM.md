# PM brain: Egg Smash Adventures
Read this first in every session and scheduled run; update it last. Keep it under ~120 lines:
replace stale lines instead of appending. History lives in git, durable lessons in LEARNINGS.md,
rules and architecture in CLAUDE.md. Since 2026-11-29 the PM runs from a NEW Claude account on the
owner's Mac (Claude Desktop); there are no server-side memory notes any more: this file IS the state.

## Mandate (owner, 2026-11-26)
- Claude = PM. Goals: discoverability + higher Play score. Revenue not a goal.
- Merge to main allowed when tests + CI are green. Gameplay/economy/UI changes: propose by e-mail first.
- Android build: owner builds on the Mac, max once a week, on request.
- Reports to yotamjacob@gmail.com, from the game mailbox. Every reply ends "Current version: X.Y.Z". Never burn the usage limit; pause and e-mail if close.
- Blocked by missing access: tell the owner the exact switch to grant it, not a manual chore.
- Owner prefers step-by-step, one step per message, and ready-to-paste Claude Desktop prompts for browser chores.
- Free only. No paid APIs (X API rejected 2026-11-27).
- Log progress, decisions and ideas in this file and LEARNINGS.md as you go, so a fresh session can resume (owner, 2026-11-29).

## Scheduled tasks (Claude Desktop scheduled tasks on the owner's Mac; run only while the app is open)
Cloud routines are not an option: the account's cloud environment blocks connect.composio.dev.
The Mac clock is America/Guatemala (UTC-6); crons are Mac time. Israel DST (2027-03-26) shifts them 1 h earlier.
| Task id | When (Israel) | Cron (Mac) | Prompt file |
|---|---|---|---|
| egg-smash-monday | Mon 07:41 | 41 23 * * 0 | agents/routine-monday.txt |
| egg-smash-thursday | Thu 08:23 | 23 0 * * 4 | agents/routine-thursday.txt |
| egg-smash-x-post | Tue + Fri 16:00 | 0 8 * * 2,5 | agents/routine-x-local.txt |
agents/routine-x-cloud.txt is the old cloud (Composio browser) version, reference only.
The task's stored prompt just says "follow agents/routine-<day>.txt", so edit the .txt file, not the task.

## Access map (Composio: always pass the account id; game properties only)
- GitHub: personal account only. GIT_ASKPASS=.git/askpass.sh (untracked; prints `gh auth token --user yotamjacob`), GH_TOKEN="$(gh auth token --user yotamjacob)". The active gh login and ssh key are the owner's WORK account: never use them here. OK
- Gmail (game mailbox, sends reports, reads X codes): gmail_teng-teston. OK 2026-11-29
- YouTube channel UCdA6msDaRQkqxuHLCWwUXnQ: youtube_crone-longly. OK 2026-11-29
- Search Console sc-domain:eggbreakeradventure.com: google_search_console_aporia-lamina (shared login, owner-approved, read the game property only). OK
- Bing https://eggbreakeradventure.com/: bing_webmaster_tools_ondy-scrank (same rule). OK
- Google Ads customer 2415992841: googleads_tuik-ricrac (same rule; other customers are not the game's). Read-only. OK
- Play reviews/replies/vitals: workflow play-console.yml (secret PLAY_SERVICE_ACCOUNT_JSON). OK
- Play listing rating/installs: free curl of the public Play page (no paid scraper). OK
- X @EggSmashAdv: Claude in Chrome on the Mac, Chrome profile "Egg Smash" logged in by the owner (2026-11-29). Posting only; engagement off. OK
- Umami: share URL https://cloud.umami.is/share/IdKTt1MwfKtK4y0W (public, read-only). Run `UMAMI_SHARE_URL=<it> node tools/umami-funnel.js --days 7`. OK
- GlitchTip: no token. NOT STARTED
- Remote Control to owner's Mac: refuses all folders, cause unknown. DEAD END, don't retry

## Current state (2026-11-27)
- Play DSA trader status declared 2026-11-27 (account level, public contact email = the game mailbox).
- Live version 3.12.13 (hype clip tool + clip, 2026-11-29). CI green.
- Play: 1,000+ installs, no score shown yet, 5 reviews (all answered 2026-11-27).
- Review prompt now asks at stages 2/6/12 (>=21 days apart). Ships to Android users via the web bundle, no build needed.
- Search: ~37 impressions / 4 clicks per 28 days, almost all brand queries. Guide page "crawled, not indexed".
- Discovery shipped: llms.txt, guide FAQ + FAQPage schema, IndexNow on push, noindex on vercel.app host.
- X strategy: agents/x-strategy.md. Every live post e-mails the owner (subject "Egg Smash X: posted").
- X: first post live 2026-11-27 (entry -01). Pause lifted 2026-11-27 (upsell, not a challenge). 2026-11-29: Composio browser_use connection vanished; owner asked to reconnect + confirm the profile id.
- Ads: App campaign "ESA Installs Tier1", 153 installs Oct 28-Nov 2 at ~0.49 ILS each (15/day). Paused Nov 2-26, back on at 5 ILS/day. Target CPA lowered 8 -> 1 ILS on 2026-11-27 at the owner's request; never change budget/bids unasked.
- Beginner boost shipped 3.12.11: 12 s refill until 3 stages or 72 h. Watch reviews and first-break/stage-complete rates for 2 weeks.
- Umami 7d to 2026-11-27: 54 visitors, 92 visits, avg 219 s. game-started was 0 until v3.12.10 (duplicate track() bug, fixed); first-smash counted per page load until v3.12.10. First clean funnel week ends 2026-12-04: compare game-started -> first-smash -> first-break by visitors.

## Backlog (top = next)
00. 2026-11-29 MIGRATION (new account, in progress): done = repo, Gmail, YouTube, GSC/Bing/Ads verified; Monday + Thursday tasks being recreated as Desktop tasks (see table). Next: run each once and confirm its e-mail, then X route (backlog 0). Old account already cleaned up.
0. X RESUMED 2026-11-29 via Claude in Chrome (egg-smash-x-post, Tue+Fri 16:00, first run 2026-12-01). POSTING ONLY: automated follows/likes are off (X automation rules, 3-day-old account); propose engagement to the owner after ~4 weeks of clean posting. X scheduler had 0 scheduled posts on 2026-11-29, so the 4 queued drafts are unposted. Thursday task queues 2/week.
1. Week of 2026-12-04: check Ads installs/day and cost per install at Target CPA 1 ILS; if it barely serves, suggest 1.5-2 ILS.
2. YouTube Shorts: Composio API upload FAILED 2026-11-29 (YouTube deleted the test upload within a minute; see LEARNINGS). Next route: YouTube Studio through Claude in Chrome (owner to confirm the "Egg Smash" Chrome profile is signed into the game Google account). Scheduled: combo 12-02, theegg 12-06; smash live 11-29. Hype clip still to upload. TikTok skipped by owner.
2b. Hype clips APPROVED 2026-11-29: tools/hype-clip.js (rage, 6 worlds, album, The Egg; game SFX + Mr. Monkey theme; pixel captions; end card) -> clips/hype.mp4. Queued as X post 2026-11-29-03 (first in line, Dec 1). Mix: ~1 hype/week + casual; Thursday task renders fresh takes. Also use as a YouTube Short in the next batch.
3. Guide page indexing: game root now links to it (v3.12.12 settings links). Re-inspect in Search Console from 2026-12-10; if still not indexed, split the guide into topic pages.
