# Inbox for the owner

Cloud PM runs append one block each at the end (agents/routine-*.txt, REPORTING). The Desktop task
egg-smash-inbox posts every block below the marker in the owner's Claude chat, then moves the marker
to the end. Never edit blocks above the marker; prune old ones freely.

### 2026-12-09 youtube (run 48331173496)
needs-you:
- [ ] Egg Smash YouTube: action needed. Google asked "Verify it's you" in Studio during the upload. On the Mac run `node tools/save-login.js youtube` in ~/egg-breaker-adventure and sign in with the game Google account (finish any verification prompt), then re-run Actions > PM cloud > task youtube.
Login check passed, but the upload of clips/hype.mp4 (6 monkeys, 6 worlds, 1 egg that refuses to break) stopped at Studio's identity-verification dialog (a backdrop blocked the title box). Nothing was published.
The row stays "ready". Studio may hold an unpublished draft titled "hype" on the channel; delete it if you see it.
I did not try to bypass the verification.
Queue: hype.mp4 (ready, due Dec 9) and hype-2026-12-03.mp4 (ready, Dec 13). Both slots are covered; the Thursday task should add more rows.
Current version: 3.12.16
### 2026-12-09 youtube (run 48348816418)
needs-you:
- [ ] Egg Smash YouTube: action needed. Second attempt today hit the same Studio "Verify it's you" block. Refresh the login: on the Mac run `node tools/save-login.js youtube` in ~/egg-breaker-adventure and sign in with the game Google account (finish any verification prompt), then re-run Actions > PM cloud > task youtube.
Login check passes, but the upload of clips/hype.mp4 stops at the same title-box click blocked by a dialog backdrop. Nothing was published; row stays "ready". Studio may hold unpublished drafts titled "hype"; delete them.
Queue: hype.mp4 (ready, due Dec 9) and hype-2026-12-03.mp4 (ready, Dec 13). Both slots covered; Thursday task should add more rows.
Current version: 3.12.16
### 2026-12-10 thursday (run 48484088757)
needs-you: none
Egg Smash weekly: discovery + social, 2026-12-10
Site (v3.12.17, live): /what-happened-to-egg-breaker got a "How can I play Egg Breaker now?" section (3 steps, Play link), the same question in its FAQ schema, a sharper meta description and llms.txt. Targets "egg breaker facebook game" (GSC 30d: 24 impr, pos 6.1, 0 clicks) and Bing's "what happened to the game egg breaker how can i play it now" (5 impr, pos 5). Checked at 390 and 1280 px, nothing clips; 241 tests pass, smoke tests green.
https://www.eggbreakeradventure.com/what-happened-to-egg-breaker#play-now
Indexing: 9/10 sitemap URLs indexed. Only /egg-breaker-guide is still "Crawled, currently not indexed" (last crawl Aug 20). Next Thursday I plan to split it into topic pages (the one new page this month).
Bing: quota 100/day, submitted the changed page and llms.txt. Top Bing query week to Dec 4: "adventure hunt egg smash" 16 impr, 1 click.
X queue (5 queued): Dec 11 hype2, then smash clip, theegg clip, new hype3 (clips/hype-2026-12-10.mp4, new captions + Sun Wukong music), then a monkey-bonus tip with shots/monkeys.png.
YouTube: hype Short live Dec 9 https://youtube.com/shorts/FV72V22l6X0 (Mac route worked). Ready: Dec 13 hype-2026-12-03, Dec 16 hype-2026-12-10, Dec 20 a fresh combo take.
Candidate replies: none found (no free way to search X).
Play listing: read it, facts match the game (400 items, 7 egg types, 6 monkeys, The Egg). No new proposal this week.
Proposals waiting: 1 (Ads budget, hold until Dec 14), ask me in chat.
Current version: 3.12.17
### 2026-12-11 xpost (run 48798012905)
needs-you: none
Egg Smash X: posted
X text: Rage mode on, multipliers stacked, a whale in the album and a golden egg that just laughs at us. (hype clip, entry 2026-12-03-01)
https://x.com/EggSmashAdv/status/2131389601671758262
Bluesky: posted entry 2026-11-27-02 (album shot): 400 items. 59 stages. 6 monkeys with opinions about your hammer technique.
https://bsky.app/profile/eggsmashadv.bsky.social/post/3n4fkppacrs2c
X queue: 5 entries still queued after this post.
Current version: 3.12.17
### 2026-12-14 monday (run 49216416734)
needs-you:
- [ ] Ads budget decision: CPI fell to 0.70 ILS (50 installs for 35.16 ILS, Dec 7-13), under the 1 ILS bar we set. PM advice: raise the daily budget 5 -> 8 ILS and keep Target CPA 1 ILS. Reply yes/no; I change nothing without your yes.
Egg Smash weekly: health + analytics, 2026-12-14
Status: GREEN. Smoke Tests green, 241 tests pass (11 skipped, same as before), live sw.js CACHE_VERSION 3.12.17 = config.js. Nothing broke, nothing fixed.
Numbers (this week vs last):
- Google Search Dec 6-12: 17 impr / 1 click, pos 8.4 (prev 27 / 1, pos 9.6). Top: "egg breaker facebook game" 12 impr pos 6.5, 0 clicks. Top page /what-happened 14 impr, 1 click.
- Bing Dec 6-12: 22 impr / 0 clicks (prev 32 / 2). Top week to Dec 11: "egg breaker game" 8 impr, 1 click, pos 3.
- Play listing: SCORE NOW SHOWN 3.8 stars from 14 ratings (prev no score, 6 reviews); 1K+ downloads. No written reviews in the last 7 days, so no replies. Vitals: no data yet.
- Umami Dec 7-14: 109 visitors (prev 97), game-started 213, first-smash 46, first-break 45. New players (clean window Dec 9-14): 36 new-player starts, 35 first-smash = 97%, first-break 97% of smashers. The 7-day line reads 121% only because Dec 7-8 predate the newPlayer flag; next week's window is clean.
- Google Ads Dec 7-13: 35.16 ILS, 50 installs, CPI 0.70 ILS (prev 37.60 / 47 / 0.80). Daily 6-9 installs, budget-capped at ~5 ILS.
- YouTube: Dec 13 Short live https://youtube.com/shorts/L_TvWqRXpdI ; ready Dec 16 and Dec 20.
Gaps and actions:
1. "egg breaker facebook game" still 0 clicks at pos 6.5 after the Dec 3 title and Dec 10 FAQ. Action: Thursday split the guide into topic pages as planned and re-check this query's CTR on Dec 21 before touching the title again.
2. Score 3.8 is below 4.0 and we can't read star-only ratings via the API. Action: keep the review prompt as is; Thursday read the Play page star histogram to see if 1-star ratings drive it.
3. Activation is ~97%, so first-tap is solved; the open question is day-1 return. Action: next Monday add a returning-player line (game-started newPlayer=no) to tools/umami-funnel.js.
Current version: 3.12.17
### 2026-12-15 xpost (run 49557791744)
needs-you: none
Egg Smash X: posted
X text: This is the whole game and honestly that's the point. Tap egg, egg breaks, stuff falls out. (smash clip, entry 2026-11-27-03)
https://x.com/EggSmashAdv/status/2132839224504447181
Bluesky: posted entry 2026-11-29-03 (hype clip): Six monkeys. Six worlds. 400 prizes. One golden egg that refuses to break.
https://bsky.app/profile/eggsmashadv.bsky.social/post/3n4pmmgg2uz23
X queue: 4 entries still queued after this post.
Current version: 3.12.17

### 2026-12-17 thursday (run 49988477198)
needs-you: none
Egg Smash weekly: discovery + social, 2026-12-17
Site change (v3.12.18, CI green, live): new page https://www.eggbreakeradventure.com/egg-smashing-game targeting "egg smashing game" (Bing shows it nearly every week since Oct, plus "smashing eggs game", "egg smash game online", "virtual egg smash game"). How a smash works, hits per egg, skills, the album, FAQ with schema (incl. "no real-money prizes", since Bing also shows scam "egg smash jackpot" queries). Linked from Keep reading on guide, play-online, what-happened and vs-original; sitemap + llms.txt updated. December's one new page.
Indexing: Google 9/10 sitemap URLs indexed; /egg-breaker-guide still "Crawled - currently not indexed" (last crawl Aug 20). GSC 30d: "egg breaker facebook game" /what-happened 30 impr pos 6.3, 0 clicks; "egg breaker game" home 2 impr 1 click. Bing: submitted the new page, guide, play-online, vs-original, llms.txt (quota 100/day).
X: queued 2 (6 queued now): hype4 with a fresh clip clips/hype-2026-12-17.mp4 (space music, frames checked) and a casual question post (1-hit eggs vs the 20-hit Black egg).
YouTube: Dec 16 Short live https://youtube.com/shorts/wB-F9dmUvXs . Ready: Dec 20 combo, Dec 23 hype-2026-12-17, Dec 27 theegg-2026-12-17 (fresh Banana Storm take).
Candidate replies: none (no free way to search X from here).
Play listing: read it, facts match the game (400 items, 7 egg types, 6 monkeys, The Egg). No new listing proposal.
Proposals waiting: 1 (Ads budget 5 -> 8 ILS/day), ask me in chat.
Current version: 3.12.18


### 2026-12-18 xpost (run 50310814472)
needs-you: none
Egg Smash X: skipped (bot check)
X: Cloudflare bot-protection page on the GitHub runner (not a login problem). The X entry stays queued; the clock retries within the hour, up to 3 times.
Bluesky: posted entry 2026-11-29-02
https://bsky.app/profile/eggsmashadv.bsky.social/post/3n4x5zjfmkl2z
Text: Question for egg smashers: do you save your multipliers for the rare eggs, or smash everything the second you get one? #indiedev #gamedev
Current version: 3.12.18

### 2026-12-18 xpost retry (run 50321753177)
needs-you: none
Egg Smash X: posted
X text: Somewhere in the game there's a golden egg that never breaks. You get a swarm of flying monkeys. Good luck. #pixelart #indiegame (theegg clip, entry 2026-11-29-01)
https://x.com/EggSmashAdv/status/2133941427541582017
Bluesky: already posted today (entry 2026-11-29-02), nothing new.
X queue: 4 entries still queued after this post.
Current version: 3.12.18

### 2026-12-18 xpost (run 50333234438)
needs-you: none
Egg Smash X: check failed (network, not login)
X: check failed with page.goto net::ERR_SOCKET_NOT_CONNECTED at https://x.com/home (runner network error, not a login or bot-check page). Nothing was posted. X already posted earlier today (theegg clip, https://x.com/EggSmashAdv/status/2133941427541582017), so no slot is lost; the next Tue/Fri run retries as normal. If this repeats on the next slot, refresh the login: on the Mac run `node tools/save-login.js x` in ~/egg-breaker-adventure and sign in as @EggSmashAdv.
Bluesky: already posted today (entry 2026-11-29-02), nothing new.
Current version: 3.12.18

<!-- reported up to here -->
