# Steel Badge Changelog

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
