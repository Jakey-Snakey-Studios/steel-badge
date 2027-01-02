# Steel Badge Backlog

Target device (Jacob, Dec 20, 2026): **PC first.** Build, tune and sign off on the RTX laptop in a desktop browser (1920x1080, mouse and keyboard, controller where the game has one, 60 fps cap). The iPad mini is no longer the target or the release gate: keep touch play working where it exists, but never trade PC quality for it. Only Scrap Dome stays iPad mini first.

Stage: First Playable   Current version: 0.19.0 live (29 Dec 2026; the bot finished all five episodes without errors on the public files, still open: the list below). The road to 1.0: docs/plan-1.0.md

**Lead light gun game (Jacob, Dec 20, 2026).** Steel Badge is the light gun game to finish first, and it is cabinet-first: built for Jacob's 2-player arcade cabinet (two light guns, two joysticks, RTX 3050 desktop, TV), then mouse on PC and touch on iPad. Nobody Leaves Hollis Street and Erebus are paused until Steel Badge reaches 1.0. Cabinet spec: `docs/cabinet-layer.md`.

## Heavy Hits (0.21.0, 1 Jan 2027, Jacob's list)
- [x] Hit box and aim, laser out, heavier reactions, four rounds, pickups, van and truck
- [ ] Jacob's ears: Magnum, Buckshot and the body blows. His call: the four round names
- [ ] Try the near-miss size with the real X-Gunner

## Light Gun Standard (0.20.0, 1 Jan 2027)
- [x] Shared Light Gun Mode, calibration, impact, pace and near misses (Jacob, card 0101-1725)
- [ ] Try it with the real X-Gunner: calibration, kick, and how the pace feels

## In Progress 28 Dec 2026: 0.19.0 Hard Polish (Resume Here, Unfinished)
Jacob lifted the pause on 28 Dec 2026. Branch `claude/hard-polish`, folder `.claude/worktrees/hard-polish`. Not pushed. The test page is still 0.18.1, live 0.14.1. Full handover with commands: `~/.claude/notes/handoffs/steel-badge.md`. Method, films and speeds: `docs/hard-polish.md`.

**Done 28 Dec:**
- [x] Ship hull looked at: plain grey plates, no longer camouflage; faint mottling close up.
- [x] Title pictures for stages 3, 4 and 5 (rail yard, refinery, mothership street).
- [x] Meridian Point: six men moved to hidden starts, two of them routed round cover. `ep4check.mjs`: 0 problems. Not seen in the game yet.
- [x] Three paths in Midnight Line and two in The Visitors no longer brush doors, luggage, a post or a crate. `ep3check.mjs` and `ep5check.mjs`: 0 problems. Not seen in the game yet.
- [x] Bot shoots a grey taking aim before the Overseer's lamp. Not run yet.
- [x] Test page build made (`next/`), with its own title pictures and `jss-pad.js`.

**Next:**
- [ ] EP=4 `entrance.mjs` and `fullrun.mjs`, both ways; `overseer.mjs`; EP=5 `fullrun.mjs`; EP=3 and EP=5 `entrance.mjs`. None has run since the changes above.
- [ ] Watch the changed entrances move; `duo.mjs` and `touch.mjs`.
- [ ] Publish 0.19.0 to the test page, completion review, close-ups of the men. Live only on his yes.

**Not tested:** two players, touch, the cabinet, sound by ear, and the speed of stages 2 to 4 against 0.18.1.

**Small open items:** roof doorway ends in a dark panel; ticket gates are plain cabinets; no solids on the wreck, the bulwark and the barrier arm; no rubble at the Chairman's wreck.

**Waiting on Jacob:** is this the right cast, and should the Snakey Quest method become a studio skill?

## 1.0 Checklist (Locked Dec 20, 2026; anything new goes to 1.1)
- [ ] Episodes 1 to 4 playable start to finish, each with its boss (Harbor Run, Tower Siege, Midnight Line, Meridian Point)
- [ ] Cabinet layer: two players with drop-in, coin/start keys and Free Play, attract mode, top 10 with initials, calibration and gun-test screen, per-player continues
- [ ] X-Gunner checked on the cabinet: joystick mode for two guns, button map, off-screen reload
- [x] First-person gun: big futuristic pistol, no hand (0.8.1)
- [ ] Licensed music chosen by Jacob (stage, boss, results)
- [ ] Holds 60 fps on the cabinet's RTX 3050 with no frame spikes at stops or the boss
- [ ] Mouse play on PC and touch play on iPad still work
- [ ] Jacob's sign-off on the cabinet

## P1 (Fix Now)
- [x] 0.8.1 phone and iPad memory fix: works on Jacob's phone, live. Still to check on a real iPad — Dec 22, 2026
- [ ] Cabinet layer step 1: top 10 high scores with initials, coin/start keys (5/6 coin, 1/2 start), Free Play default — Dec 20, 2026
- [ ] Cabinet layer step 2: attract mode (bot demo, high-score table, Press Start) after 60 s idle — Dec 20, 2026
- [ ] Cabinet layer step 3: two-player state, HUD, P2 drop-in (P2 on a gamepad gun), per-player continues — Dec 20, 2026
- [ ] Cabinet layer step 4: calibration and gun-test screen — Dec 20, 2026

## P2 (Planned)
- [x] Powered rounds (six shot types) and a heavy wave at every stop (0.12.0, test page) — Dec 23, 2026
- [x] 0.9.1 UI and menu design pass on the test page — Dec 23, 2026
- [x] Jacob signed off 0.9.1 and it went live, with Episode 2 — Dec 23, 2026
- [ ] X-Gunner check on the cabinet when it arrives: does it have a joystick (gamepad) mode, so two guns can be told apart in the browser? Button map, off-screen reload, calibration — Dec 20, 2026
- [x] Episode 2: Tower Siege (Medium), live in 0.9.1. Bank tower hostage takeover, lobby to the rooftop. Boss: an attack helicopter — Dec 20, 2026
- [x] Two notes from Review 9: the gunship flies by leaning, the floating billboard is gone; plus the dead melt into the ground, Jacob's rule for every game (0.11.1), live — Dec 23, 2026
- [x] Thirteen notes from Review 8: officer finish and pistol grip, skylight entry, tower interiors, stronger Reflex, gunship finish, armour hits, faster loading (0.11.0), live in 0.11.1 — Dec 23, 2026
- [x] Reflex dives and health recovery (0.10.0), live in 0.11.1 — Dec 23, 2026
- [ ] Episode 3: Midnight Line (Hard). Elevated train chase, tunnel and rail yard. Boss: an armoured truck — Dec 20, 2026
- [ ] Episode 4: Meridian Point (Final). The syndicate's island refinery HQ. Boss: the syndicate leader — Dec 20, 2026
- [ ] Episode 1 boss rig: Brick Halloran on an armoured forklift. In 0.8.0 he fights beside his car; the asset library has no realistic forklift, so one has to be sourced first — Dec 20, 2026
- [ ] Licensed music shortlist for Jacob to audition (stage, boss, results); Holst's Mars is a placeholder — Dec 20, 2026
- [x] A cop pistol viewmodel with hands (the crooks' low-poly pistol stands in) — Dec 20, 2026

- [x] (0.8.0: the first shot compiled the muzzle flash; warmed up now) Frame spikes: the boss stop has 2 frames of 98-124 ms and the run start 210-280 ms in the headless bot (1920x1080, RTX); find what compiles or loads there — Dec 20, 2026
- [ ] One slow frame (about 110 to 145 ms, RTX) as the results screen appears after the boss; found with tools/qa/hitch.mjs — Dec 21, 2026
- [ ] (0.8.0 did Episode 1's camera, waves and street dressing; still to watch in motion) Audit against the remaining Dead Man's Hand rulings: camerawork (creep forward in fights, lean toward the action, bank into turns), fuller waves and street dressing, matched asset quality and nothing floating, watched in motion — Dec 20, 2026
- [x] Bot mode's enemy screen-height log comes back empty (the stops mode still logs it) — Dec 20, 2026 (fills again as of 0.6.1)
- [ ] Two Warehouse catwalk thugs (-12.4,-30 and 12.4,-30, up 3.6 m) are still only about 12% of the screen tall after 0.6.1's tighter view; the far-hit floor keeps them fair, but bringing their marks closer would read better — Dec 21, 2026
- [ ] Watch 0.5.0 in motion in a Visual Editor review (blink-out timing, Easy mode feel, runners' feet) — Dec 20, 2026

- Not doing (Jacob, Dec 20, 2026): trimming the cast's animation keys to cut about 4 MB of download. He said leave them; don't raise it again unless he reports slow loading.

## P3 (Polish And Ideas)
- [ ] Partner Theo Ruiz on screen in cutscene stills between stops
