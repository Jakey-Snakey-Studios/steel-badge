# Steel Badge Changelog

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
