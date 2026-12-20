# Steel Badge Changelog

## 0.2.0 PC First (Dec 20, 2026)
- PC-first port, no content changes. A desktop browser gets the high tier: pixel ratio up to 2 (touch stays at 1.25), 4096 sun shadow map redrawn every frame (touch: 2048, every other frame), up to 16x anisotropic filtering, MSAA.
- Touchscreen laptops count as PCs (fine primary pointer); iPhones and iPads still get the touch tier. `?tier=touch|phone|desktop` still forces a tier.
- 60 fps frame cap for high-refresh screens.
- Keyboard: Enter or Space starts from the title, continues, and moves on from the tally. Help line lists R, Esc or P, Enter.
- HUD corners, score, boss bar and menus scale 1.33x at 2560x1440 and up.
- `tools/qa/pc.mjs`: headless PC check (tier, mouse and keyboard controls, real-time fps).

## 0.1.0 Harbor Run (Dec 20, 2026)
- Episode 1: Harbor Run. The Port Halcyon Task Force breaks up a Black Meridian gun deal at the docks: The Gate, The Stacks, Loading Bay, The Warehouse, The Pier, and Brick Halloran on the pier as the boss.
- Scripted crooks step out of doors and gaps, pop up from cover and take aim from container tops, the catwalk and the ship's deck. Lock-on rings close green to yellow to red before each shot; a hit breaks the aim.
- Hit-location impacts with hit-stop, falls that keep taking juggle hits, bodies that stay until they land, disarms, civilians to protect.
- Six-round service pistol, semi-auto, off-screen or right-click reload. Five badge lives, arcade continues, a rank at the end.
- Daylight harbour from Kenney's City Kit Industrial; crooks from Quaternius's Ultimate Animated Character Pack.
