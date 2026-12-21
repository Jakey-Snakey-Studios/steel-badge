# Cabinet Layer: Shared Spec For The Light Gun Games

Jacob's plan (Dec 20, 2026): the light gun games are cabinet-first. They are built for his 2-player arcade cabinet (Lenovo desktop, RTX 3050, two light guns plus two joysticks, on a TV), then adapted to mouse on PC and touch on iPad.

Steel Badge is the lead game. The cabinet layer is built here first as one module (`src/cabinet.js`), then copied into Nobody Leaves Hollis Street (dead-aim, same engine), Erebus and Gun Range.

## What The Layer Does

1. **Two players.** Each player has a gun, a cursor colour (P1 red, P2 blue), a life row and a score. P2 can join mid-game by pressing Start 2 (arcade drop-in). Co-op only, shared rail, no friendly fire.
2. **Coin and start.** Standard arcade keys, as used by MAME and most joystick encoders: `5` coin P1, `6` coin P2, `1` start P1, `2` start P2, `Esc` pause or exit. Free Play is the default (the coin screen is skipped), with a setting for credits.
3. **Attract mode.** After 60 s idle on the title, a bot-played demo runs (the existing bot), alternating with the high-score table and a "Press Start" screen. Any trigger or Start returns to the title.
4. **High scores.** Top 10, three initials entered with the gun (shoot the letters) or the joystick, saved on the machine.
5. **Calibration and gun test.** A screen with four corner targets and the centre. It shows where each gun lands, checks off-screen reload and the side buttons, and turns the Sinden border on or off.
6. **Continues.** The existing countdown, now per player: "P2 Continue? 9".
7. **Kiosk.** Runs full screen in Chrome kiosk mode from a desktop shortcut, with no browser UI. The cursor is hidden; each player's crosshair is drawn by the game.

## The Two-Gun Problem (Check With The X-Gunner)

A browser sees every mouse as one shared pointer, so two guns in mouse mode both move the same cursor. Two players therefore need the guns in **joystick (gamepad) mode**, read through the Gamepad API as absolute X/Y axes:
- GUN4IR and Sinden both have a joystick mode in their own setup software.
- The X-Gunner: check its modes when it arrives (backlog item).
- One player keeps working with a mouse-mode gun, as now.

The layer reads P1 from the mouse or the first gun pad and P2 from the second gun pad. Joystick encoders show up as gamepads too; they are told apart by their name and axis count, and mapped once on the calibration screen.

## Order Of Work

1. High scores with initials, coin/start keys and Free Play (no hardware needed).
2. Attract mode (uses the existing bot).
3. Two-player state, HUD and drop-in, tested with a mouse plus a gamepad stick as P2.
4. Calibration and gun-test screen.
5. X-Gunner check on the real cabinet: button map, joystick mode, off-screen reload. Fix what it finds.
6. Copy the module into the other three games.
