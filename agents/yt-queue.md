# YouTube Shorts: @EggSmashAdventures (channel id UCdA6msDaRQkqxuHLCWwUXnQ)

Since 2026-11-29 the game channel is connected in Composio (account youtube_crone-longly, game-only).
The Thursday task marks passed Shorts live via the public oEmbed endpoint
(https://www.youtube.com/oembed?url=<url>&format=json -> 200 = public) and, when 1 or fewer remain
scheduled, uploads and schedules the next 3 itself (clips from tools/capture-clips.js), falling
back to a Claude Desktop prompt for YouTube Studio if the API route fails.
Schedule: Sun + Wed 17:00 Asia/Jerusalem. Same description/tags/category on every Short:
category 20 (Gaming), tags [egg smash, egg breaker, idle game, casual game, pixel art, indie game, mobile game],
description = the one on vHPOUhphMuM (read it with GET videos?part=snippet). Not made for kids.

Mac route (since 2026-12-09): Claude Desktop task egg-smash-youtube on the owner's Mac runs Sun + Wed 17:00 Israel
(agents/routine-youtube-mac.txt) and uploads the FIRST row with status `ready` through YouTube Studio in a visible Chrome
(tools/yt-upload-mac.js, profile ~/.egg-smash/yt-chrome-profile), publishing it Public at that moment. The cloud route
(pm-cloud task `youtube`, tools/yt-upload.js, YT_COOKIES) is manual only: Studio blocks runner uploads at "Verify it's you". Rows already scheduled inside Studio keep status `scheduled` until oEmbed shows them public.
To queue a Short: add a table row with the clip path, title, slot date + 17:00, a dash for the URL and status ready
(the clip must be committed to main). A ready row is uploaded only on or after its date.

API recipe: DO NOT USE. Tested 2026-11-29: the upload and the publishAt both returned success, then YouTube
DELETED the video (nrfRCbyiYgw, "Deleted video" in the uploads list) within a minute, no e-mail notice. Cause unknown
(likely Composio's shared API project). Upload through YouTube Studio in Chrome instead. Kept for reference:
1. COMPOSIO_REMOTE_WORKBENCH: download https://www.eggbreakeradventure.com/clips/<clip>.mp4 (it must be deployed
   first), `upload_local_file(path)` -> s3key, then run_composio_tool('YOUTUBE_UPLOAD_VIDEO', {title, description,
   tags, categoryId:'20', privacyStatus:'private', videoFilePath:{name, mimetype:'video/mp4', s3key}},
   account='youtube_crone-longly'). A plain path string is rejected.
2. COMPOSIO_PROXY_EXECUTE youtube PUT https://www.googleapis.com/youtube/v3/videos?part=status with body
   {id, status:{privacyStatus:'private', publishAt:'<slot in UTC, 15:00Z in Israel winter>', selfDeclaredMadeForKids:false,
   embeddable:true, license:'youtube', publicStatsViewable:true}} (the upload tool has no publishAt field).
3. GET videos?part=status,contentDetails&id=<id> until uploadStatus is "processed"; record the row here.

| Clip | Title | Scheduled (Israel) | URL | Status |
|---|---|---|---|---|
| clips/smash.mp4 | Tap egg. Egg breaks. Stuff falls out. 🥚🔨 | 2026-11-29 17:00 | https://youtube.com/shorts/vHPOUhphMuM | live |
| clips/combo.mp4 | When the multipliers line up 😮 x2, x3, CAUGHT! | 2026-12-02 17:00 | https://youtube.com/shorts/g9Jao2ICPe4 | live |
| clips/theegg.mp4 | A swarm of flying monkeys vs one golden egg 🐒🥚 | 2026-12-06 17:00 | https://youtube.com/shorts/XXS_GY7JpS0 | live |
| clips/hype.mp4 | 6 monkeys, 6 worlds, 1 egg that refuses to break 🥚🔨🐒 | 2026-12-09 17:00 | https://youtube.com/shorts/FV72V22l6X0 | live |
| clips/hype-2026-12-03.mp4 | Rage mode, 6 worlds and a whale in the album 🐳🔨 | 2026-12-13 17:00 | https://youtube.com/shorts/L_TvWqRXpdI | live |
| clips/hype-2026-12-10.mp4 | Tap. Crack. Repeat. Until the golden egg fights back 🥚🐒 | 2026-12-16 17:00 | https://youtube.com/shorts/wB-F9dmUvXs | live |
| clips/combo-2026-12-10.mp4 | Multiplier pops, gold rains, nine seconds of bliss 🔨✨ | 2026-12-20 17:00 | - | ready |
| clips/hype-2026-12-17.mp4 | Pick a monkey, fill the album, meet the egg that hits back 🐒🥚 | 2026-12-23 17:00 | - | ready |
| clips/theegg-2026-12-17.mp4 | Banana Storm! The swarm goes triple speed on the golden egg 🍌🐒 | 2026-12-27 17:00 | - | ready |
