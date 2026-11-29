# PM brain: Egg Smash Adventures
Read this first in every session and scheduled run; update it last. Keep it under ~120 lines:
replace stale lines instead of appending. History lives in git, durable lessons in LEARNINGS.md,
rules and architecture in CLAUDE.md. Memory notes (server-side) hold owner decisions and accesses.

## Mandate (owner, 2026-11-26)
- Claude = PM. Goals: discoverability + higher Play score. Revenue not a goal.
- Merge to main allowed when tests + CI are green. Gameplay/economy/UI changes: propose by e-mail first.
- Android build: owner builds on the Mac, max once a week, on request.
- Reports to yotamjacob@gmail.com. Never burn the usage limit; pause and e-mail if close.
- Blocked by missing access: tell the owner the exact switch to grant it, not a manual chore.
- Owner prefers step-by-step, one step per message, and ready-to-paste Claude Code desktop prompts for browser chores.
- Free only. No paid APIs (X API rejected 2026-11-27).

## Scheduled tasks (claude.ai, cloud, connectors Gmail + Composio, repo attached)
| Task | When (Israel) | Prompt file |
|---|---|---|
| Monday health + analytics | Mon 07:41 | agents/routine-monday.txt |
| Thursday discovery + social (drafts X posts) | Thu 08:23 | agents/routine-thursday.txt |
| X posting + engagement (hosted browser) | Tue/Wed/Fri/Sun 10:30; posts Tue+Fri only | agents/routine-x-cloud.txt |
This session cannot edit task prompts (permission checker refuses). Change the .txt file, then
ask the owner to paste it into the task's Edit dialog.

## Access map (details in memory note reference-analytics-access)
- Search Console sc-domain:eggbreakeradventure.com, Bing https://eggbreakeradventure.com/: Composio. OK
- Play reviews/replies/vitals: workflow play-console.yml (secret PLAY_SERVICE_ACCOUNT_JSON). OK
- Play listing rating/installs: Composio GETANYAPI_PLAYSTORE_APP (paid per call, cap $0.02). OK
- X @EggSmashAdv: Composio browser_use profile (free offer), codes via Composio gmail "eggsmash-mail". OK
- Umami: share URL https://cloud.umami.is/share/IdKTt1MwfKtK4y0W (public, read-only). Run `UMAMI_SHARE_URL=<it> node tools/umami-funnel.js --days 7`. OK
- Google Ads: Composio googleads, customer 2415992841 only (others on the login are not the game's). Read-only. OK
- GlitchTip: no token. NOT STARTED
- Remote Control to owner's Mac: refuses all folders, cause unknown. DEAD END, don't retry

## Current state (2026-11-27)
- Play DSA trader status declared 2026-11-27 (account level, public contact email = the game mailbox).
- Live version 3.12.12. CI green.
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
00. 2026-11-29: owner is moving the PM work to a NEW Claude account separate from the yoga business (handoff text given to him; not stored in this public repo). Until the new account takes over, the old scheduled tasks keep running; once the new ones run, the owner disables the old three.
0. X PAUSED 2026-11-29: Composio's free hosted browser (browser_use instant account) is gone; the X task skips quietly and still does the YouTube check. Owner decides: X's own post scheduler via a Claude Desktop batch prompt (free, no engagement) vs paid Browser Use (~$1 free then pay-as-you-go) vs leave paused.
1. Week of 2026-12-04: check Ads installs/day and cost per install at Target CPA 1 ILS; if it barely serves, suggest 1.5-2 ILS.
2. YouTube Shorts: 3 scheduled via Studio (agents/yt-queue.md), last one 2026-12-06. Next batch prompt due in the Thursday e-mail of 2026-12-03. No Composio YouTube (other business). TikTok skipped by owner.
3. Guide page indexing: game root now links to it (v3.12.12 settings links). Re-inspect in Search Console from 2026-12-10; if still not indexed, split the guide into topic pages.
