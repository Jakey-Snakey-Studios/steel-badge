# Steel Badge Backlog

Target device (Jacob, Dec 20, 2026): **PC first.** Build, tune and sign off on the RTX laptop in a desktop browser (1920x1080, mouse and keyboard, controller where the game has one, 60 fps cap). The iPad mini is no longer the target or the release gate: keep touch play working where it exists, but never trade PC quality for it. Only Scrap Dome stays iPad mini first.

Stage: First Playable   Current version: 0.5.0

## P1 (Fix Now)

## P2 (Planned)
- [ ] Episode 2: Tower Siege (Medium). Bank tower hostage takeover, lobby to the rooftop. Boss: an attack helicopter — Dec 20, 2026
- [ ] Episode 3: Midnight Line (Hard). Elevated train chase, tunnel and rail yard. Boss: an armoured truck — Dec 20, 2026
- [ ] Episode 4: Meridian Point (Final). The syndicate's island refinery HQ. Boss: the syndicate leader — Dec 20, 2026
- [ ] Episode 1 boss model: Brick Halloran on an armoured forklift rig (he is a scaled-up Blue Soldier for now) — Dec 20, 2026
- [ ] Licensed music shortlist for Jacob to audition (stage, boss, results); Holst's Mars is a placeholder — Dec 20, 2026
- [ ] A cop pistol viewmodel with hands (the crooks' low-poly pistol stands in) — Dec 20, 2026

- [ ] Frame spikes: the boss stop has 2 frames of 98-124 ms and the run start 210-280 ms in the headless bot (1920x1080, RTX); find what compiles or loads there — Dec 20, 2026
- [ ] Audit against the remaining Dead Man's Hand rulings: camerawork (creep forward in fights, lean toward the action, bank into turns), fuller waves and street dressing, matched asset quality and nothing floating, watched in motion — Dec 20, 2026
- [ ] Bot mode's enemy screen-height log comes back empty (the stops mode still logs it) — Dec 20, 2026
- [ ] Watch 0.5.0 in motion in a Visual Editor review (blink-out timing, Easy mode feel, runners' feet) — Dec 20, 2026

- [ ] Loading, next step: the 8 cast GLBs are about 2.2 MB each on the wire, half of it the same 30 animation clips stored in every file. Trim redundant animation keys (about 48% of keys are reproducible by interpolation; keep first and last keys so one-shot end poses hold) or share one clip file across the cast, then re-run tools/qa/clips.mjs and the bot — Dec 20, 2026

## P3 (Polish And Ideas)
- [ ] Partner Theo Ruiz on screen in cutscene stills between stops
- [ ] Light gun check (X-Gunner): button map, off-screen reload, calibration screen
