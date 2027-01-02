# Steel Badge Changelog

## 0.21.1 Every Edge (live 1 Jan 2027, small fix)
Jacob, 1 Jan 2027: yes to the Gun Range 0.12.4 edge fix in every light gun game.
- **The crosshair reaches every edge of the screen** with a calibrated gun, for the gun and the mouse. The saved calibration used to keep both off the strip at the edge (`lib/jss-lightgun.js`, from the Showcase repo's `studio/`).
- Nothing else changed. **Checked** with a simulated gun on every menu button. **Not checked:** on the real light gun.

## 0.21.0 Heavy Hits (live 1 Jan 2027, Jacob: "hit box feels off, did we mess with the aim mechanic here? ... more impact, heavier body reactions to shots")
- **Aim:** 0.20.0 had blown the hit areas up 1.3 times and bent near misses onto the middle of a bone. Now a shot is tested against the man's own drawn triangles in his current pose (`src/body.js`). An arm held in front no longer saves the head or chest behind it. The pistol's small random spread is gone. A miss by 1.8% of the screen's height still counts (3.2% on Easy, 1.8% more in Light Gun Mode) and lands on the edge it passed.
- **Laser sight removed**, for both players.
- **Reactions:** the whole body is knocked back, tipped and turned, bones swing further and settle slower, kills are carried back along the ground, and the landing jars the body and lifts dust. Recorded body blows and a short dark spray sit under each hit.
- **Ammo (working names):** Magnum, Buckshot, High-Ex, Incendiary. Ricochet, Stun Arc, Triple Shot and Armor Piercing are gone.
- **Pickups:** a real model for each round, in its own paint, thrown with a tumble. No tint, no coin spin.
- **Van (The Gate) and armored truck (Midnight Line):** driven along a curve with turning wheels, braking, body lean and tyre smoke (`src/drive.js`). The truck's hull is now its own box to a shot, not two big balls.
- **Checks:** `tools/qa/heavy.mjs`, `tools/qa/rounds.mjs`.
- **Kills drop fast:** the sway at the start of each recorded fall is skipped, so a man is down in about half a second.
- **Near misses** count with a vehicle standing behind the man.
- **Speed** at 1920x1080 on the RTX 4060, same test, 0.20.2 then 0.21.0: The Gate 12.5 and 13.6 ms a frame in the thick of it, Loading Bay 14.5 and 12.9 ms. No real difference.
- **Played through by the bot:** all five episodes, no errors. Episode 4 costs the bot 6 to 8 lives, the same on 0.20.2; one of three runs ended on the Continue screen.
- **Not checked:** on a real light gun, and the sounds by ear.

## 0.20.4 Gun Found (live 1 Jan 2027, small fix; Jacob: "steel badge failed to recognize gun at all")
- **The aim follows the gun.** Windows lists the X-Gunner (XGUNNER-P1) as a mouse, a keyboard, a serial port and a game controller. While it aims as a mouse, its controller stick rests in the middle. `src/cabinet.js` knew the gun by its name and read that stick as the aim, so on every frame the aim went to the middle of the screen and the shared crosshair was hidden. A gun's stick now counts only once it moves, and a mouse move takes the aim back. Gun Range already ignored a still stick.
- **A gun in stick mode** gets the shared crosshair on the menus, where it had none.
- **The kick follows the game in front.** With several of our games open, only one page could hold the gun, and the first kept it. A page that is not in use now lets it go and takes it back when you return (`lib/gunlink.js` v1.2, from Dead Man's Hand 0.32.2). Checks: `gunlink.mjs` and `guntabs.mjs` in the Showcase repo.
- One pull that arrives as both a click and a controller button is one shot.
- **Checks:** `tools/qa/gunstick.mjs` (no browser) and `tools/qa/gunreal.mjs` (the page with a simulated gun: 6 wrong on 0.20.3, 0 on 0.20.4).
- **Not checked:** the real gun in the game. The kick for each shot, with the new `lib/gunlink.js`, was not yet run in this page. A browser shows a page the controller only after one of its buttons is pressed, and it was not seen whether Jacob's gun does that.

## 0.20.3 Bottom Buttons (live 1 Jan 2027, small fix; Jacob: "the bottom buttons on all the games are unselectable by the gun")
- **The bottom buttons can be shot in Light Gun Mode.** A gun that reads a little low, or whose reading stops at the screen's edge, lands below the last row, and that shot was thrown away. In menus it now presses the nearest button above it (`lib/jss-lightgun.js`).
- While playing, a shot off the screen counts as before.
- **Checked** with a simulated gun that reads 8% low. **Not checked:** on a real light gun. An uncalibrated gun can still press a button one row down, so calibrate in Light Gun Set-Up.

## 0.20.2 Menus That Fit (live 1 Jan 2027, small fix; Jacob: "Steel badge menu is too big and goes off the screen fix it")
- **The title fits** at all 11 sizes checked, from 844x390 to 3440x1440, with Light Gun Mode on and off. The logo started up to 119 px above the screen. Episodes, difficulty and the small buttons share one width, the small buttons stand three in a row, and the logo is a little smaller. The big light gun buttons keep their size.
- **The gold plate is the button the shot presses.** With a saved calibration, `:hover` followed the uncorrected gun and lit a neighbour.
- **Slow Graphics note** sits at the right, out of the button column.
- **Checks:** `tools/qa/menus.mjs` and `tools/qa/gunpress.mjs`.
- **Not checked:** on a real light gun.

## 0.20.1 Gun Kick (live 1 Jan 2027, Jacob: Claude Desk card 0101-0a2b)
- **Gun Kick row in Settings** (Connect, On or Off, and Try It with this game's weapons). It was only inside Light Gun Set-Up before. Shared code: `lib/jss-lightgun.js` v1.1.
- Connecting works in Light Gun Mode: the same press used to ask for full screen, and the browser then refused its list of guns. The row says what is wrong (`lib/gunlink.js` v1.1, from Dead Man's Hand 0.30.1).
- High-Ex and Triple Shot give a double kick; the other powered rounds kick like a magnum, the service pistol once.
- Fixed: with one X-Gunner connected, player 2's shots kicked player 1's gun. **Add Gun** connects a second one.
- Tested with a simulated X-Gunner. **Not checked:** the real gun.

## 0.20.0 Light Gun Standard (live 1 Jan 2027, Jacob: Claude Desk card 0101-1725)
- **One Light Gun Mode**, the same in all seven shooters (`lib/jss-lightgun.js`, rules in the Showcase repo's `studio/LIGHTGUN.md`): no pointer, one crosshair from the title screen on, full screen with Esc kept for the game, a thin white border, no gun in hand, big buttons that forgive a near miss.
- **Calibration:** five marks in Settings, Light Gun Set-Up. One correction for every shooter on the site.
- **Generous hits:** hit areas 1.3 times the body (1.6 on Easy). A near miss takes the nearest man you can see, by head, chest, gut or hips; it used to know only the middle of the chest.
- **Impact:** Dead Man's Hand's star on men, drums, boxes and the gunship. The old one lasted 0.06 s.
- **Laser sight** for both players: red, or blue for player 2, with a white dot on a man.
- **Pace:** a pistol shot each click, up to ten a second; powered rounds on whole beats of it.
- **X-Gunner kick** (`lib/gunlink.js`, from Gun Range 0.11.0): connect once in Light Gun Set-Up.
- **Not checked:** on a real light gun, and no sound was listened to.

## 0.19.0, Hard Polish, with 0.15.0 to 0.18.1 (live 29 Dec 2026, Jacob: "check that all of the pending versions of the apps are pushed live")
- **New cast.** 15 Microsoft Rocketbox people in place of the Mixamo and Sketchfab crooks: seven thugs, two suits, four guards, Brick Halloran and the Chairman. They keep the bumps and shine of their own cloth and skin, black cloth stays black, and shadows fall on them.
- **Harbor Run.** Steel deck plate, worn warehouse floor with shutters and pipework, photographed skyline, far shore buildings, burnt vehicles that look burnt, sharper dock props.
- **Tower Siege.** Air-conditioning plant, ducts and brick buildings on the roof; chairs, clutter and three desk layouts on the trading floor; sofas in the lobby; real planting on the plaza.
- **Midnight Line.** Brick house fronts from a real facade kit, a rebuilt depot, lit rooms behind open doors, varied cover.
- **Meridian Point.** Brick wings round the Chairman's office and a wreck after it, sea haze, a bow on the boat, computers in the control room, numbered tanks.
- **The Visitors.** Waterfront under the skyline, a platform and dead train in the subway, new street fronts, condensers on the roofs, plated ship core.
- **Title pictures** on the main menu and for episodes 2 to 5.
- **Entrances.** Five men on the train, in the subway and on the docks no longer brush doors, luggage or posts.
- **Demo and test bot.** At the Overseer it shoots a grey who is taking aim before the lamp.

## 0.18.1 (Dec 25, 2026), test page
- **New mothership.** The Visitors now uses the studio's Dome Ship from Bunker Zero in place of a small saucer blown up to size: plated hull, lit rim and a glowing glass dome.
- **Saucer hulls** show their plates from the street instead of reading as black shapes.

## 0.18.0 (Dec 25, 2026), test page
Episode, boss and place names are working names.
- **Meridian Point.** Episode 4: a boat run through chase boats, a jetty, a choice of pipe yard or gantries, a flare deck and the Chairman in his office.
- **The Visitors.** Episode 5: saucers over a blacked-out city, greys that blink from place to place and fire beams from their hands, and the Overseer behind three shields.
- **Boss entrances.** The Collector, the Chairman and the Overseer each arrive in a short camera shot that shows the weak spot. Nothing hurts the player during it, and a trigger cuts it short.
- **The truck** comes into the yard nose first, round the loading dock, and slides to a stop.
- **Maker names** are off the parked cars and the van.
- **Fixed.** The dead leave with the boat or train they fell on; a raised gas bottle explodes where it stands; High-Ex works on the gantry floor.
- **Two players.** A second light gun or controller joins at any time, with its own badges, score, rounds and continue.
- **Cabinet.** Coin and Start keys, Free Play or credits, gun calibration, a white border for camera guns, and a show between games: demo, top 10, title.
- **One campaign.** The episodes are joined by a line of story on the way to the next one, a camera shot as each begins and ends, and credits after the last.

## 0.17.0 (Dec 24, 2026), test page
Midnight Line, reworked after Jacob's review.
- **Characters.** Every man keeps his own neck, shoulders and ankles in every movement. The long necks and pointed feet came from one man's movements being copied onto bodies of another build.
- **The roof.** Air units, crew hatches, vents, a cable run and ladders at the car ends, all sitting on the real curve of the roof. Men climb out of the hatches and over the edge, hands on the rim. The player goes up and down by ladder.
- **Dives on the train.** The officer slides or rolls along the roof or the aisle, never sideways, and the camera stays inside the car with him. In the yard and on the pier he lands on the ground he was standing on.
- **The rail yard.** Tracks with rails and ties, parked cars, a signal tower, buffers with red lamps, a brick crew building and the depot beyond.
- **Cover.** Things that belong there: stacked ties, relay cabinets, a parked van, crates on the flatcar. Boxes that stood for nothing are gone.
- **Sky.** The night sky over the city shows; it was cut off by the view distance.
- **The tunnel.** Dark all the way ahead until the train brakes for the yard.
- **The loose car.** A red lamp on a stand marks its wheel chock, so it can be seen and shot past the van and the cabinets.
- **Speed.** The men use a lighter material.
- **Camera.** The view tips far less in a dive. The officer climbs down to the flatcar looking at the floor he is heading for, steps straight across between the cars, and sinks smoothly when the last badge goes.
- **The second train** takes its dead with it, and the truck stops short of the camera when its charge lands.

## 0.16.0 (Dec 24, 2026), test page
Episode 3, Midnight Line. A new stage at night in the rain, seven stops long.
- **The way there.** Ticket hall, last platform, then a choice: through two train cars, one of them dark, or over the roof. After that a flatcar with a second train alongside, a tunnel and the rail yard.
- **Set pieces.** A loose freight car that rolls through whoever stands in its way once its coupling pin is shot, a mid-boss in the yard, and The Collector, an armored truck with firing ports, a charge that can be stopped, a crew and a roof gun.
- **Story.** Short radio messages at each stop, and a closing line that leads to the next stage.
- **Sound.** Recorded train ride, coupling, brakes, passing train, thunder and truck engine.
- **Title screen.** Episodes sit two to a row, with room for the next stages.

## 0.15.0 (Dec 24, 2026), test page
- **Sound pass.** 47 new recorded sounds. The player's gun has eight takes, each one a separate .44 shot with weight, a futuristic edge and its own distant tail. Crooks fire a 9 mm of their own. Heads, bodies and armor each sound different, and bodies and boots land with a real thud. Explosions have more weight and debris. The reload is a magazine out, a magazine in and the slide. Menus have move, confirm and back sounds, and the rank is stamped on. The gunship's rockets were silent; now they launch. Late and quiet takes corrected.
- **The gun follows the crosshair.** It slides and turns so the barrel points where the shot goes.
- **Men on ropes.** A hit swings the man and his rope together. He no longer slides off his line, crouches in mid-air or puts his hands up there, and a killed man falls all the way down.

## 0.14.1 (Dec 24, 2026), live, with 0.12.0, 0.13.0 and 0.14.0
- **Lettering.** Jacob picked option D: Sofia Sans Extra Condensed stays on names, numbers and buttons; the small text is IBM Plex Sans Condensed.
- **How To Play** in shorter lines, one per entry.

## 0.14.0 (Dec 24, 2026), live with 0.14.1
Menus, text and loading, reviewed screen by screen.
- **Loading.** A real bar that counts every file as it arrives and every slice of the first draw; it only moves forward. A picture of the harbor sits behind it, with a tip under it. Each episode has its own bar.
- **When a load fails** the game says so and offers Try Again. It used to hang on the loading screen. A browser with no 3D graphics gets its own message.
- **Warnings.** A heavy wave, a mid-boss and a boss come in on a striped warning plate with an alarm. Last Badge flashes under the badges when one is left.
- **Settings.** Music and Sound Effects each have a volume. Crosshair Off now works without Light Gun on.
- **Wording.** Badges, never lives; takedowns, never kills; American spelling; the reload sign names the button in the player's hand.
- **Menu feel.** Screens slide in, the rank is stamped on, controller hints use the game's lettering.
- **Effects.** Shared studio explosions, fire and smoke for drums, vehicles, High-Ex, firebombs and the gunship (?fx=0 keeps the old ones).
- **Look.** The shared studio look, inside the game's own finishing pass: surface wear, contact shadows, sharpening and fine grain (?look=0 shows the picture without it).
- **Smoother.** Every effect and every kind of HUD lettering is drawn once while loading, and the first combo no longer stalls the picture.

## 0.13.0 (Dec 24, 2026), live with 0.14.1
Longer Episodes 1 and 2, and reasons to play them again (docs/plan-1.0.md).
- **Pick a route.** Each episode forks once: two boards light up and a shot at either half of the screen chooses. Seven seconds, then it takes the way not played last time. Episode 1: Board The Ship or Stay On The Pier. Episode 2: Stair Head or Water Tank.
- **New stops.** The Deck, The Far Pier, Stair Head and Pump House, three waves each. The rail can climb now (route points carry a height).
- **Mid-bosses.** The Foreman and The Captain: a big armoured man with his own health bar at the end of each new stop. Beating one gives a badge back.
- **Hard.** Rings close a third quicker, three men may aim at once, bottles come sooner, badges take longer to earn back.
- **Top 10** with three initials, by shot, click, controller or keyboard (src/board.js). Bot runs never count.
- Episode 3's waves, doors, cover and truck boss are written as data and rules (src/ep3.js, src/truck.js, tools/qa/ep3check.mjs) but not in the game: they wait for the train and truck models.

## 0.12.0 (Dec 23, 2026), live with 0.14.1
Jacob: "create powerups for random enhanced bullets ... several powered up shot types to help move the gameplay", and more play time. The whole road to 1.0 is in docs/plan-1.0.md.
- **Powered rounds** (src/rounds.js). A takedown now and then throws an ammunition box in the air; shoot it and the gun loads it. High-Ex, Incendiary, Armour Piercing, Ricochet, Stun Arc, Triple Shot. All six come up before any repeats. No extra buttons, no reload while loaded, never more than a plain round for a civilian. The gun's lights, flash and ammo row take the round's colour.
- **Heavy waves.** Every stop but the bosses ends with two more groups (levels.js `surge`), and the first man down drops a powered round.
- New check: tools/qa/rounds.mjs.

## 0.11.1 (Dec 23, 2026), live, with 0.10.0 and 0.11.0
Jacob's two notes on Review 9.
- **Gunship flight.** It slid on springs and rocked about its skids, with a fast shake when hit. New flight model (src/flight.js): the pilot asks for a lean, the lean is what moves it, it leans back to stop, and the body hangs from a point under the mast. A jammed gun is one shove it recovers from; pistol rounds no longer rock it. It comes in over the edge and flares nose-up. The crash rolls slowly instead of shaking. `node tools/qa/flight.mjs` checks the motion as numbers.
- **Floating sign.** The orange SUNWAVE board by the helipad was a street billboard with nothing holding it up. Removed. The big blank wall it hid in the skyline photo now has windows (tools/sky_wall.py).
- **Bodies melt into the ground.** Jacob's new rule for every game: the dead lie 3 s, then sink and dissolve over 1.9 s (crooks.js vanish, cast.js). They used to blink out. Crooks who give up dissolve standing.

## 0.11.0 (Dec 23, 2026)
Jacob's thirteen notes on Review 8.
- **Officer.** The Mixamo model's own relief and shine maps, dropped by the first build, are back, over a midnight blue finish (tools/polish_tex.py). A struck metal badge with real relief sits over the heart.
- **Roll.** The clip is a rifleman's; the arms and fingers now come from the pistol stance and the support hand is placed on the grip every frame (crooks.js twoHands).
- **Skylight.** The lobby has a glass skylight; the two SWAT men break through it (levels.js `glass`), with 170 shards and a recorded break. A man hit on the rope holds on and slides faster; he used to stagger in mid-air.
- **Rooms.** Lobby, trading floor and vault rebuilt: walnut, black marble, brass, carpet tiles, framed prints, desk clutter, vault doors, counting tables, bullion. Each room has a baked photograph and its own surfaces mirror it, corrected for where they stand (tower.js photographRooms); lamps throw pools instead of one even wash.
- **Reflex.** Rounds leave rings that bend the picture, a wave opens and closes the dive, dust hangs, casings float, colours split at the edges, fire and brass stay warm while the air goes cold. Still automatic, still one trigger.
- **Gunship.** Blurred rotor discs that keep their speed in slow motion; panel lines, rivets and worn edges; dark mirrored canopy.
- **Armour hits.** Rounds on guards showed only thin needles, which read as misses. They now show the hit star and knock chips off the plate.
- A hit star behind the officer no longer draws over the officer in the outside shot.
- **Loading.** The warm-up built shaders for the wrong picture buffer, so a second set was built on first use. It now builds the right one once. Room reflections are baked files (tools/rooms.mjs; run it twice after changing a room).

## 0.10.0 (Dec 23, 2026)
Jacob: "more ways to regenerate health, not too much but enough to help stay alive in proportion to hits" and "a bullet time or reflex mechanic ... including a camera cinematic of the player making dramatic dives".
- **Reflex** (src/reflex.js). Takedowns fill a meter (12 points; headshots and disarms 2). When it's full, the next shot that would have cost a badge becomes a dive, and so does being outnumbered. 1.35 s outside the officer (leap left or right, combat roll, slide), then 3.6 s first person, low and tilted, the world at 26% and the gun at full speed. Nothing hurts the cop until it ends. The trigger skips the outside shot. Still one trigger.
- **The officer** (tools/cast/cop.py): Mixamo's Vanguard in police navy, cyan visor, shield, POLICE on the back, the player's own pistol in hand, aimed at the nearest gunman.
- **Health.** 9 points of takedowns bring a badge back, a third quicker for each further badge missing; every fifth hit on a boss counts. A stop with no hits gives one back. At two badges or fewer one man per stop drops a field kit, and jamming the gunship's gun can too.
- Fixed from the editor pass: gunship rockets fly straight at the visor and stay on screen to the end (each one used to slide off it for its last 0.3 s); the two lobby balcony men, only heads above a wall, now run in on the floor.
- A dive with nobody left in view ends after 0.8 s and puts 70% of the unused time back in the meter.
- The second pair in the first Lobby wave runs in (they walked 10 m, leaving the screen empty for about 4 s).
- Shot-down rockets burst into fire and dark smoke (they were a flat red ball), and scores show below the boss bar instead of behind its name.
- In Reflex the picture cools, the edges streak while the camera is outside, rounds can be seen in the air, and the music drags.

## 0.9.1 (Dec 23, 2026) New Menus And HUD (Live)
Design pass on every screen. Went live on Dec 23, 2026 with Episode 2, Tower Siege.
- **Title.** Harbor Run and Tower Siege each have their own big button; Easy and Normal are both visible.
- **Look.** A navy slab with a red, white and blue stripe on the left, the harbour in full view on the right. The scanlines are gone.
- **Type.** Sofia Sans Extra Condensed, bundled in `fonts/`. The old headline relied on Impact being on the computer, so phones and iPads showed something else.
- **HUD.** Bigger badges for lives, rounds you can count, and it scales with the screen.
- **Results.** The rank is pinned up as a gold badge.
- How To Play, Settings, What's New and Credits each have their own screen, over the title and over the pause screen.
- The title and its buttons fit in a short browser window.
- Arrow keys, Enter and Esc work in every menu (`jss-menu.js`).
- A Pause button on phones and iPads, where there was no way to pause.
- `tools/next.mjs` refuses to overwrite `next/` when it is newer than the root.

## 0.9.0 (Dec 22, 2026)
Jacob: "move to the next phase and expand this game it's looking good".
- **Episode 2: Tower Siege** (src/tower.js, src/heli.js, levels.js). One ride up the Halcyon Trust tower at sunset: The Plaza, The Lobby, a lift, Trading Floor, The Vault, a lift, Roof Access, The Helipad. 15 waves, about two and a half minutes for the bot.
- **Boss: a gunship over the helipad.** A ring closes on its chin gun before each gun run: three hits jam it (two on Easy). Rockets can be shot down. The engines take double damage; at half health they burn and it comes back harder.
- SWAT men drop on ropes from the canopy and the mezzanine; doors, desks, planters, trolleys and air units are cover. Every surface has its own bullet sound.
- Episode 2 opens from the title or straight after Harbor Run, and loads while the score is up.
- Working names (Jacob's call): Halcyon Trust, Black Kite.
- `tools/qa/entrance.mjs` and `touch.mjs` take EP=2.

## 0.8.14 (Dec 22, 2026)
- Six real .22 ricochets (Freesound, CC0) replace the old gadget-pack whine everywhere, about 4 in 10 shots off steel, fewer off concrete and cars. Boots landing and guns dropping no longer set one off.

## 0.8.13 (Dec 22, 2026)
Jacob: "bullet sounds need to be real ... hitting objects and ricochet sounds", "feels slow when moving".
- Bullet strikes have their own recorded takes (6 steel, 5 concrete, 3 car body; `tools/bullet_sfx.py`), picked by the surface (`b.m` on cover boxes), louder and a beat after the shot. Boots landing and guns dropping keep the old sounds. The ricochet whine is still the old one.
- Walk between fights 6 to 8 m/s, pushing up in a fight 1.7 to 3 m/s, pause between waves 0.9 to 0.5 s.
- The title screen warns when the browser draws on the built-in Intel chip.

## 0.8.12 (Dec 22, 2026)
Jacob: "poor framerate and graphics? how is this possible".
- three.js was re-checking 131 materials in full every frame; now about 2 (`steadyMats` in src/game.js). Causes: the 0.8.0 effects pass couldn't see the lights, so the light setup seemed to change twice a frame; two-sided glass was drawn in two goes; car parts shared materials between meshes with and without tangents. Stills before and after match.
- Measured on the RTX 4060 laptop: when the graphics chip passes about 87 C it slows itself from 2670 to 1710 MHz, whatever is drawing.

## 0.8.11 (Dec 22, 2026)
Jacob on the tattooed dealer: "this guy is a little strange".
- His skeleton's wrist joints miss his gloves: the right one sits up the forearm, the left one in the palm. So the gun lay at the heel of his glove, too far out for the other hand, which rolled palm-up. The gun now sits by the knuckles (`gs` in `handsOf`), comes back to arm's length, and the left hand uses his real wrist (`WRIST`).

## 0.8.10 (Dec 22, 2026)
Jacob on the 0.8.9 holds: "arms are clipping".
- The idle clips stand about 26 degrees side-on with the gun shoulder back, so the gun arm cut up to 4 cm into the chest. `square` in src/crooks.js turns the body from the hips until the shoulders face the cop, lets the spine take what is left, and turns the neck back so the face stays put.
- The ready grip sits nearer the gun shoulder and both elbows go further out.

## 0.8.9 (Dec 22, 2026)
Jacob: "we've lost frame rate and graphics" and "none of these guys are holding the gun right".
- Sharpness: the title screen's speed check counted loading as one slow frame, so a 125% display fell from pixel ratio 1.25 to 1.0 (64% of the pixels) at once, for good. Stalls and hidden tabs no longer count, the median of 3 s decides, and full resolution comes back. The same fault is in 0.8.1 live.
- The test page (or `?stats`) shows fps, slowest frame, drawn size and graphics chip by the version number.
- Gun holds (`hold`, `grasp`, `handsOf` in src/crooks.js): fingers are bent round the grip from each character's own bind pose, the support hand is turned and placed against the gun hand, and low ready is the same two-hand hold in front of the belt. A hit knocks the support hand off for a moment.

## 0.8.8 (Dec 22, 2026)
Jacob asked for the Crisis Zone hit on the armoured men.
- SWAT and the boss: a burst from the PS2 version of Crisis Zone was read frame by frame. A soft white ball in an orange glow, with long tapered needles redrawn about 50 times a second. Quick follow-up rounds make it grow; it thins out about 170 ms after the last one. Everyone else keeps the hit star.

## 0.8.7 (Dec 22, 2026)
Jacob: "bullet impacts need to be larger, can you screen grab some arcade shooter hits and compare?" and, on the boss's container: "clipping the container into the ground?"
- Hits: stills of Time Crisis II, Time Crisis 3 and Crisis Zone were scaled to the same man height. Their flash is up to 48% of the man, ours was about 20%. It is now about half, melts from white through yellow to uneven orange points, and throws long white-hot sparks (Crisis Zone). The light on the body is warmer and reaches further.
- Containers with open doors: the pier's planks ran straight in, so they looked sunk. They now have a 15 cm raised timber floor behind a steel sill, and the men step down off it.
- Feet: the sole is measured from each character's own shoe mesh, not from joints; the boss hovered several cm over his shadow.

## 0.8.6 (Dec 22, 2026)
Jacob on the boss: "walk still looks odd"; on the firebomber: "using explosive as a gun?"
- Boss: a heavy strut (walk_swagger, already in the library) with the revolver at his side, instead of the stooped pistol walk. His stride is timed for his 2.25 m, and rounds no longer bob him about on the way out.
- Everyone's feet: the clips' hips sat too low or high on our bodies, so soles went 20 cm into the floor and floated 9 cm within one stride. The lower sole is now put on the floor every frame (`plant` in src/crooks.js).
- Firebomber: free-armed run, walk and stand instead of the pistol hold, always the same masked man, the bottle held neck up with the flame on it, and a real overhand throw (Mixamo goalkeeper throw).
- Extra clips live in assets/cast/mx/swagger.json and throw.json, cut by tools/cast/rope.py.

## 0.8.5 (Dec 22, 2026)
Jacob on the hits: "it looks like an explosion, can it look more like it does on the arcade shooters?" Looked at stills of Time Crisis II and Virtua Cop 3.
- The hit is a hard white star with thin yellow points, about chest-wide, painted solid instead of added as light. Full size at once, held by the hit-stop, then snaps shut in three frames. The orange halo, the smoke puffs and the second star are gone.
- The hit lights the body round it (`HITLIGHT` in src/cast.js), and small red flecks and bright specks fly off.
- Fixed: `Lines` quads were wound away from the camera and culled, so no spark, ember or tracer had ever been drawn. They are now, and thinner, and your bullet streaks leave the barrel of the gun you see.
- Fixed: a first shot fired after the gun's step drew its muzzle flash a metre wide for one frame, filling half the screen.
- tools/qa/impact.mjs photographs hits frame by frame.

## 0.8.4 (Dec 22, 2026)
Jacob on the rope men: "looks weird, is there an animation or pose online for this?"
- Mixamo's "Climbing A Rope" (With Hands And Feet), moved onto the SWAT skeleton by tools/cast/build.py and cut out by tools/cast/rope.py into assets/cast/mx/rope.json. It loads as an extra clip, so the cast files are unchanged.
- He hangs back with his boots on the line and his hands locked to the rope, gun away until he lands, then eases into his stance. The posed-in-code grip is gone. The rope hangs straight under his weight and swings only after he lets go.

## 0.8.3 (Dec 22, 2026)
Jacob's notes on Review 2: the rope pose, only the SWAT man should rappel, men too far on the pier, the boss stutters and floats, and two clips.
- Boss: hits no longer shove him back or freeze the picture while he walks out.
- Men coming out of a doorway or a container fade up from black (uFlash below 0 darkens), so the dark never slices them. The open containers have a lit floor and walls that take shadows.
- Living men steer round each other (keepApart). Falling and lying bodies slide clear of crates and walls (clearBody).
- Ropes: guard_swat only. New grip, still posed in code; a Mixamo clip is the plan.
- The camera pushes up further at The Stacks, The Warehouse and The Pier. The pier men come over the edge, from behind crates or from the container, at 4 to 9 m; two stay on the ship's deck in the first wave.
- tools/qa/entrance.mjs also checks the boss under fire, two men in one doorway, and 24 bodies behind cover.

## 0.8.2 (Dec 22, 2026)
Jacob's notes on Review 1: men who "appear out of nowhere", one clipping through a door, a hit box blocked by the van, a gap in the roof, a texture on the guard hut, and a pier that's "too far away".
- Every entrance rewritten (src/levels.js). New in src/crooks.js: `via` corners, `climb` over an edge, `rope` from the roof, and doors that walk the man straight out past the leaf. Shot on the rope he falls; shot on the edge he drops back.
- Doors hang on the side away from where the man is going. Two open containers with a real inside on the pier (openBox in src/harbor.js).
- The pier fight pushes 2.5 to 3.5 m closer. The boss stop moved from z -54 to z -60, and his marks are 5 to 7.5 m away (was 9.5 to 13.6).
- The van and the cars are hit on their own side profile, not on one tall box.
- Guard hut: the brick base stands proud of the plaster (they shared a plane and flickered) with a stone sill. The warehouse skylight stops short of the end walls.
- Tools: tools/qa/entrance.mjs checks every entrance (hidden start, clear path, seen at the mark) and the van's shape; tools/qa/stills.mjs takes stills of any moment.

## 0.8.2, First Part (Dec 21, 2026) Gun And Feel
Jacob: "something seems a little sluggish on the movement and shooting", "I don't want to see the hand", "make the gun look like ... a big futuristic pistol", "100+" fps.
- New first-person gun: "Cyberpunk Pistol" by asdasd1211 (assets/fp/lfg.glb, built by tools/gun.mjs). No hand. Spring recoil, a reload dip, glowing parts that pulse on each shot.
- The 60 fps cap is gone: up to 170 fps, `?fps=60` brings a cap back. Shadows refresh by time, not by frame, with a 3072 map (was 4096).
- The gun fires on the click itself, not the next frame. A click during a reload or between rounds is kept, not dropped. Hit-stop and slow motion no longer hold the trigger.
- Effects added every frame (police lights, tyre dust) are scaled by the frame time, so they look the same at 60 and 165 fps (CLOCK.k and CLOCK.h; tools/qa/glowrate.mjs).
- The crosshair moves with the pointer event; the gun follows the aim faster.
- Walks between fights are quicker (5.2 to 6 m/s, shorter start) and the camera turns faster.
- Tools: tools/qa/feel.mjs shoots the gun poses, tests the trigger and times frames.
## 0.8.1 (Dec 22, 2026) Phone And iPad
- **Why.** Dead Man's Hand ran on the phone and the other shooters closed. It was the only one that shrank its pictures for phones; iOS closes a page that uses too much graphics memory.
- **How.** `next/src/lowmem.js` shrinks each picture as it is decoded, on phones and tablets only: models 256 px on phones and 384 px on iPads, the held gun and tiles 512, signs and sprite sheets 1024, skies 2048. `?tier=phone` or `?tier=touch` tests it on a PC.
- **Measured** (simulated iPhone 844x390 and iPad mini 1133x744, headless Chrome), peak graphics memory: phone 1,133 to 181 MB, iPad 223 MB.
- **PC unchanged.** Same picture sizes and graphics memory as before at 1920x1080. Windows is always treated as a PC, touchscreen or not.
- Before this, a touchscreen PC was treated as a tablet and lost the PC picture.
- Played on Jacob's phone and promoted live, Dec 22, 2026. Not yet checked on a real iPad.

## 0.8.0 (Dec 21, 2026)
Jacob: "the gunplay is good in steel badge, do a hard graphics and gameplay pass on the first level so we can move to the rest". The gun, its flash and the hit sparks are unchanged.
- Picture (src/post.js, PC only; touch keeps the old path): ambient occlusion, AgX tone map and grade, 4x MSAA; effects draw on their own layer. `?post=0` turns it off.
- Docks: photographed sky that also lights the scene, normal and roughness maps on every surface, wet ground and puddles, new sea, a darker warehouse lit by skylight and lamps, built crates, worn road paint, real vehicles.
- Set pieces (src/stage.js): fuel drums, gas bottles and vehicles explode and chain, the hoist load drops, first-aid boxes give a life, firebombs can be shot in the air or in the hand.
- Fights: the route in src/levels.js has fuller waves, three beats a stop, a van that crashes the gate, ambushes between stops, and push-ups in the last beats. The boss fights beside his car (blow it up to hurt him) and calls in his crew at half health.
- Camera leans to the action and banks into turns.
- Title screen: a Credits panel for the CC BY artists.
- Fix: the first shot of a game stalled for about 45 to 60 ms (the muzzle flash was compiled on first use); it is now drawn once behind the loading screen.
- Tools: tools/next.mjs builds the test page; tools/qa/run.mjs has a `stage` mode for the set pieces; tools/qa/hitch.mjs lists slow frames and their cause.

## 0.7.0 Impact (Dec 21, 2026)
Jacob: "fix the muzzle flash, make it better. stop the white flash when hit, replace it with an impact similar to arcade shooters."
- Muzzle flash: the old one was one big flat star centred halfway down the slide, so it read as a sticker on the gun. The muzzle point is now found from the gun's own front-most vertices (the bounding-box guess sat too low), and the flash is a group just ahead of it: a smaller star (fresh frame each shot), a white-hot core, a forward flame cone, a warm glow, and a real point light that lights the slide and gloves for the shot. 50 to 65 ms, popping open and fading.
- Hits: the 2-frame white body flash is gone. Every hit throws an arcade hit spark instead (`impactHit` in src/fx.js): a jagged yellow-white starburst with orange spikes (four variants) sized from its distance to about 12% of the screen height, a warm halo, hot sparks and a little blood mist.
- Checked at 1920x1080 on the RTX 4060 (headless Edge, muted): stills of the flash and of hits near and far, no console errors. Not yet watched in motion.

## 0.6.3 (Dec 21, 2026)
- Fix: shots missed what the crosshair was on. The 0.6.1 bigger crosshair used the CSS `scale` property, which also scaled the crosshair's position, so at 1080p it was drawn 1.25 times as far from the top-left as the real aim point. The scale now comes after the move in the crosshair's transform, so it stays centred on the aim at every size.

## 0.6.2 (Dec 21, 2026)
- Pointer stays visible on menus; hides only in play once a controller or light gun is used (Jacob, 21 Dec).

## 0.6.1 Bigger Targets (Dec 21, 2026)
Playtest note: the targets and rings were all very small. Same fix as Dead Man's Hand 0.15.2.
- View: field of view 56 to 50 degrees at 16:9 (fitFPS in src/game.js), so crooks stand about 14% larger on screen.
- Lock-on rings: at least 18% and at most 40% of the short screen side across (was 46 to 260 px), sized to the crook a little larger than before; ring lines, spikes and centre dot grow with the screen (--lk = height / 540).
- Crosshair: 25% bigger at 1080p, growing with the screen (--xs).
- Far crooks: head and body hit areas never shrink below about 2.2% of the screen height (head 70% of that), so distant shots are fair (HIT.tf in src/crooks.js).
- Checked at 1920x1080 on the RTX 4060 (headless Edge, muted): bot run rank S, no standing, gunless, unfair, in-prop or overlapping men, no console errors. Ring stills checked at the Gate and the Warehouse. Not yet watched in motion.

## 0.6.0 New Faces (Dec 20, 2026)
The user picked four free Sketchfab characters (CC BY 4.0) to make the crooks look like criminals. Each was cleaned up in background Blender (split from multi-character scenes, guns removed, put in a rest/A pose, dealer's fingers straightened and spread), auto-rigged on Mixamo, given its original textures back by material name, then built by tools/cast/build.py --mx with the usual 29 clips.
- New thug templates: thug_balaclava, thug_mohawk, thug_dealer, thug_masked (src/crooks.js), alongside Leonard, David and Alex; all warmed up at load.
- Left out: the second man from the "Thugs" model (cap and beard). His source fingers are fused in a curl, so Mixamo only gives mitten hands; three fixes failed. Kept in the asset library for a later pass.
- Bot run: rank S, no console errors or failed requests.

## 0.5.4 Undercover (Dec 20, 2026)
- The user judged the 0.5.3 dressing "utterly terrible": the five crook files are restored from 0.5.2. The dress() step in tools/cast/build.py now runs only with --dress.

## 0.5.3 Hard Cases (Dec 20, 2026)
The user asked for the Mixamo crooks to look more like criminals. tools/cast/build.py gained a dress() step (per-character DRESS list) that recolours parts of the existing mesh by bone weight and adds small props:
- Leonard: black knit ski mask with an eye slit, leather gloves.
- David: olive knit beanie, dark sunglasses, gloves.
- Alex: red bandana over the lower face, gloves (keeps his own cap and aviators).
- Joe: dark sunglasses. Josh: dark sunglasses, gloves.
- Sunglasses are two glossy lenses, temples and a bridge, skinned to the head bone. Knit textures are generated. Each file grew by under 40 KB.
- Bot run: rank S, no console errors or failed requests.

## 0.5.2 Quick Draw (Dec 20, 2026)
Loading: the live page downloaded 35.4 MB on the wire (GitHub Pages gzips, but PNG textures don't shrink). Now about 27.5 MB.
- assets/fp/fp_hands.glb: its four 1024 px PNG textures re-encoded as WebP (colour q90, normal maps q95) by the new tools/fp/webp_glb.py, as the pistol and cast already are. 10.46 MB -> 3.85 MB (8.97 MB -> about 3 MB on the wire). Same resolution; a 1920x1080 still of the viewmodel differs by under 0.5 levels on average.
- music/mars_boss.mp3 (1.9 MB) is no longer fetched at startup (preload none): it streams when the boss stop starts.
- First-person arms: a near clipping plane cuts anything of the arms closer than 16 cm to the eye, so the open end of the left sleeve no longer swings into view when aiming right; the hold follows the cursor's yaw a little less (0.06, was 0.1).

## 0.5.1 Sharp Again (Dec 20, 2026)
- The 0.4.0 arcade filter is off by default (the user judged the 384-line, low-texture look "absolute garbage"): full resolution and full harbour textures again (?lines=384 still shows it).
- The Mixamo cast rebuilt at full quality: about 7,000 triangles and 1024 px textures (tools/cast/build.py --mx).
- No civilians (the user's call): the four civilian acts are gone (removed in 0.5.0's levels.js commit), the civilian templates are no longer loaded, and the help line about dock workers is gone.
- First-person pistol: "FPS pistol animations" by Cransh (CC BY 4.0), gloved hands with idle, fire and reload clips, drawn in its own pass with a 50 degree camera (core.js POST; game.js buildVM2/stepVM2). Spec-gloss materials converted and textures cut to 1024 px by tools/qa/fp.mjs. Held low and just right of centre, turning a little toward the cursor; the reload clip is timed to the 0.55 s reload. The old code-built arms are retired.

## 0.5.0 Fair Play (Dec 20, 2026)
Lessons from the Dead Man's Hand light-gun overhaul (docs/dead-mans-hand-overhaul-notes.md) applied to Steel Badge.
- Easy mode (title button, remembered; ?easy / ?normal force one): lock-on rings take two thirds longer (tellK 0.6), one crook aims at a time, hit areas 30% bigger (the gun hand unchanged), 2 s safe after a hit, auto reload when empty. Normal is unchanged.
- Fairness rule: a crook takes aim only when his chest or head is on screen and the camera has a clear line to it (game.js seen). The sight check runs 5 times a second per man, not every frame (crooks.js losT).
- Blink-out (Jacob's ruling): bodies lie 3 s after the death clip has finished, then blink out over about 1.1 s, slowly at first and quicker at the end; a round on the body restarts the lying clock. Surrendered crooks blink out after 2 s instead of vanishing. Bodies no longer sink.
- Foot speed: walk and run clips play at ground speed / planted-foot speed (cast.js userData.foot: 40 samples, lowest 40% of foot heights, median slide). Walks were already right; runs had been rated about 20% fast (4.5 vs 3.6 m/s), so runners skated.
- Paths: the Gate and Stacks pop-ups rose inside their crates (marks moved behind them); the hut, both loading-bay staff doors and the wheelhouse door had men cross the wall beside the doorway (start points re-aimed through the doorway); the pier thug walked up out of the water over the pier edge (now steps out from behind the pier crate); one corner graze and one crate hug fixed.
- QA: tools/qa/run.mjs bot mode disables the cache through CDP and runs the Dead Man's Hand checks every 10 ticks (dead men standing after 4 s, aiming with no gun, aim started off screen or behind cover, living men inside a prop's box, men closer than 0.45 m). tools/qa/clips.mjs checks one-shot clips hold their end pose (all 13 models pass) and lists foot speeds.

## 0.4.0 Arcade (Dec 20, 2026)
- New cast from Adobe Mixamo characters (13: Joe and Josh as syndicate suits; Leonard, David and Alex as thugs; Swat and Swat Guy as armoured guards; Pete as Brick Halloran, the dock boss; Brian, Lewis, Roth, Kate and Megan as hostages), built by tools/cast/build.py --arcade (about 2,600 triangles, 256 px textures, the same 29 retargeted clips, finger grips and HeadTop/Gun bones). The guards and the boss wear their own armour, so the code-built vest is skipped (ownArmour); their damage resistance is unchanged.
- Arcade look: the 3D view renders at 384 lines and is scaled up with hard pixels (core.js LINES; ?lines=0 for full resolution). Every harbour texture is cut to 256 px (tiling) or 512 px (atlases and signs) with nearest-pixel magnification (core.js retroTextures).
- Tools: tools/qa/look.mjs (a headless lookbook for any GLB row), tools/qa/retarget.mjs with tools/retro/retarget.html (clip retargeting onto a simpler rig in the browser), tools/retro/people_variants.py. A PS1 asset test (PSX People demo) was tried and rejected; its files moved to the Game Assets library.

## 0.3.0 Sharper (Dec 20, 2026)
- Hit feel on top of the 0.2.0 impacts (bone springs, directional clips, shove, hit-stop, juggles and persistent bodies all kept): a 2-frame white body flash on every hit through a per-crook uniform (his materials are cloned per spawn on one shared program, so nothing compiles mid-fight), and an 8-spike starburst at the hit point for 80-130 ms. Juggle shoves stay on the ground (no vertical launch). Bodies lie 3 s after settling, then sink.
- HUD: score popups stack under the score (no popups at the crook). The red damage flash and the red low-life vignette are gone: a hit cracks the glass at a screen edge with the recorded hit and a glass crack. Lock-on rings zoom in over 0.15 s, size to the crook, count down cyan to red, with closing diagonal spikes; tell times 1.25-1.6 s (were 0.95-1.6).
- Rays: shots and sight lines use a 3D cover test (world.js rayCover3) that stops at the nearest box the ray really enters, so a round clearing low cover meets the wall behind it. The ship's bulwark and deck cargo now stop rounds.
- Performance: a 60 fps cap on a fixed clock with 1/60 s steps; no resolution changes during play (title screen only); the warm-up spawns every cast template, the armour, effects and open doors, draws every mesh once with culling off, compiles, and runs the first shadow pass behind the loading screen. Lights are only made at boot.
- Doors (harbor.js door/openDoor/stepDoors, levels.js door: id): the guard hut, two warehouse staff doors, four catwalk-level doors and the wheelhouse door swing open 0.35 s before the man steps out. The catwalk crooks no longer pop up behind the see-through rails.
- Textures: harbour textures regenerated at 1024-2048 px with crisp lettering drawn at full size and full-resolution photo detail (4.1 MB, was 0.74 MB); a new steel staff-door texture. Cast textures up to 1024 px (15.8 MB, was 12.0 MB).
- Cast (tools/cast/build.py): the mercenary and mafia rigs get 30 finger bones fitted to their hand meshes with weights split from the hand; Mixamo's pistol pack carries only thumb and index tracks, so middle, ring and little fingers now follow the index on every model and hands close on the grip. The head-flip bug is fixed at its source (a HeadTop leaf bone at the world origin pointed the head bone down; such joints are now dropped and big rest corrections are refused). The worker and civ_f1 were affected.
- Gun hold: a two-hand isosceles hold built from joint positions by two-bone IK: grip at face height on the line to the cop's chest, support hand under the grip, pistol turned 12 degrees so its length shows. Guards wear a helmet and plate carrier; the boss also gets a visor, shoulder and groin plates in gunmetal.
- First-person pistol: the model's bore is corrected to the hold's axis and the hold turns fully onto the aim point, so the barrel lines up with the crosshair.
- QA: bot runs step at 1/60 s with a seeded random, time every drawn frame per stop, log enemy screen heights at their marks, and save a frame sequence for a contact sheet.

## 0.2.0 Rebuilt (Dec 20, 2026)
- Realistic textured cast (Sketchfab models on one shared skeleton) with directional hit reactions and directional and head-shot deaths.
- The docks rebuilt and fully textured: container stacks, gantry cranes, the warehouse, the pier and the cargo ship, with our own signage (Halcyon Freight, Kestrel Lines, Sunreach). No more flicker.
- A proper pistol held in your hands: a textured M1911-pattern service pistol held two-handed by the studio's avatar arms (Mixamo pistol pose, IK onto the gun). Slide recoil per shot, muzzle flash at the muzzle, ejected brass, a 0.55 s mag-drop reload; the barrel turns onto the cursor. Lightgun Mode still hides it.
- Fixed: the dock worker had no head (its retargeted head bone was flipped 180 degrees into the chest; the clips are corrected in the asset and the double-sided workaround is gone).
- Cast GLBs trimmed from 18.1 MB to 11.5 MB (unused clip, constant tracks, redundant keys; tools/cast/trim.mjs). Unused Kenney City Kit and Quaternius character files removed.

## 0.1.0 Harbor Run (Dec 20, 2026)
- Episode 1: Harbor Run. The Port Halcyon Task Force breaks up a Black Meridian gun deal at the docks: The Gate, The Stacks, Loading Bay, The Warehouse, The Pier, and Brick Halloran on the pier as the boss.
- Scripted crooks step out of doors and gaps, pop up from cover and take aim from container tops, the catwalk and the ship's deck. Lock-on rings close green to yellow to red before each shot; a hit breaks the aim.
- Hit-location impacts with hit-stop, falls that keep taking juggle hits, bodies that stay until they land, disarms, civilians to protect.
- Six-round service pistol, semi-auto, off-screen or right-click reload. Five badge lives, arcade continues, a rank at the end.
- Daylight harbour from Kenney's City Kit Industrial; crooks from Quaternius's Ultimate Animated Character Pack.
