# Notes From The Dead Man's Hand Overhaul

Exported 20 Dec 2026 from the Dead Man's Hand light-gun overhaul (repo `dead-mans-hand`, game in `proto/`, prototype 0.1 to 0.15.1, Visual Editor Reviews 1 to 4). Dead Man's Hand is a first-person western light-gun shooter, so almost all of this carries straight over to Steel Badge. The full overhaul design plan is copied next to this file as `dmh-overhaul-plan.md`.

## 1. Jacob's Rulings (Standing For Light-Gun Games)

- **Virtua Cop is the model.** "Play as much like Virtua Cop as possible": copy the mechanics (lock-on rings, Justice Shots, off-screen reload, branches), but keep our own world, art and names. Time Crisis cover may be blended in, at a fast arcade pace.
- **No stage clock or timer.** It must be easy for Jakey: generous lives, an Easy mode, readable danger, generous hit areas, dynamite or grenades slow enough to shoot.
- **No red damage screen.** "Don't do that." No red tint or overlay when the player is hit, even though Virtua Cop 2 has one. Show hits another way: a small crack, a sound, a life lost on the HUD.
- **Base mechanics on studied footage, not memory.** Watch real gameplay frame by frame for timings.
- **Matched quality.** Every asset on screen must be the same quality, so nothing looks out of place next to anything else. No mixing Meshy, Poly Haven and procedural pieces at different levels. Nothing floating. Use Blender to clean up what's needed. "Real arcade quality": one coherent art kit and style.
- **Clean, simple textures.** No smeared signs; signs must read.
- **Nobody appears out of nowhere.** Every man needs a visible entrance: real doors that swing open, windows, cover he rises from. Never through walls. An area that looked empty and then had men pop up (the DMH balcony) was cut from the stage.
- **Dead stay down.** Bodies lie a moment, then blink out, slowly at first and quicker at the end ("not so fast, for effect").
- **Civilians:** Jacob hated running civilians as a penalty mechanic. Townsfolk may run by for life, but bullets pass through them and there is no penalty.
- **More people.** Fuller waves and a fuller street; dress empty space with scenery.
- **Camerawork as dynamic as arcade rail shooters:** creep forward in fights, lean toward the action, bank into fast turns.
- **PC first** (1920x1080, mouse and keyboard, 60 fps cap), tested on the RTX.
- **Mixamo markers:** Jacob places the Mixamo auto-rigger markers himself in his own Chrome. Claude uploads, downloads and builds.

## 2. Review Notes And What Fixed Them

| Review note (Jacob) | Root cause | Fix |
|---|---|---|
| Guns not held properly; pistols flying all over when men die outside | Meshy rigs had no finger bones; the gun was parented loosely; drop clip threw the gun | Re-rigged every man through Mixamo (real fingers); per-finger grip curl built from the Pistol Idle clip; the gun is placed at the centroid of the curled knuckles |
| Textures on Mixamo previews look terrible | Mixamo shows only the shape | The game keeps the original textures; Mixamo is only for the rig |
| Mismatched quality between men | Four rough models next to smooth ones | One Blender pass: Subsurf or Decimate to the same triangle budget, smooth-by-angle shading, the same texture size, at most 4 weights per vertex |
| Dead men stand back up; standing men flicker | The last key of each one-shot clip (death, hit, react, throw) wrapped to the first pose | Copy each track's second-last key over the last; the blink-out waits until the death clip has finished |
| Men upstairs came from nowhere; one walked through barrels | No visible entrance; path through props | Balcony stop removed; balcony kept as scenery |
| "Messed up guy" | One model's rig failed twice in Mixamo (fused fingers) | Replaced by a cleanly rigged model everywhere |
| Doors look bad; dark wedge in a doorway | Flat slab door, recess showing | Recessed hole, painted casing over the seam, panelled leaf with sunk panels and a knob; plain colours plus moonlit emissive rendered purple, so use the plank texture and a faint tint |
| Open door is a black hole; light band at the top | The building model's own door frame sat in front of our door | Door moved in front of the model's frame; the doorway shows a dim lamp-lit room (canvas texture) |
| Empty street, big open space | Too few props | Stagecoach, crates, hay, a horse and a back row of buildings, all reusing models already loaded (about 20 more draws). Repeat buildings turned side-on so no sign shows twice |
| Clipping at the bank porch and behind crates | Stops inside benches, rails and crate stacks; a runner's lane went through crates and through a man | Stops moved into clear lanes; men rise beside cover, not inside it; runner lanes checked against every prop |
| "Still running fast in place" | Run and walk clips stepped 1.5 to 2 times faster than the man moved, so feet slid; an ambush ran during a camera swing behind a post | Measure each clip's planted-foot speed at load and set the clip's time scale to ground speed / foot speed; ambushes start after the camera stops |
| A man stuck aiming with an empty hand | Shot mid-throw, his pistol never came back | Restore the gun in the settle and recover states |

## 3. Technical Lessons

- **Fairness rule (Virtua Cop):** nobody starts a shot from off-screen or from behind cover. A man raises his sight only when he is on screen and the camera has a clear line to his chest or head.
- **Line-of-sight cost:** testing every prop's triangles per shot cost about 10 ms indoors. Test props nearest-first by bounding box and stop at the first real hit, and run each man's clear-shot check 5 times a second, not every frame.
- **Never stall an area:** a man with no clear shot for 3 s ducks away and counts as gone.
- **Foot speed matching:** sample the clip at about 40 points, take the left foot's position relative to the hips, keep the lowest 40% of foot heights as ground contact, and use the median slide speed. Typical values: walk 2.3 to 2.9 m/s, pistol run 3.9 to 4.9 m/s at time scale 1.
- **Lock root motion** on loops (walk, run, idle, aim): pin Hips x/z to the first key, or the men drift.
- **One-shot clips:** the last key must hold the end pose (see the review table above). Check every death clip by sampling hips height after it ends.
- **Headless bot checks that caught real bugs:** dead men whose hips are above 0.8 m 4 s after death; men aiming with no gun; living men inside any prop's bounding box (expanded 0.18 m); two living men closer than 0.45 m; page errors; the bot reaching the results screen. Disable the browser cache through CDP (`Network.setCacheDisabled`), or stale models get served.
- **Expose a debug handle** (DMH uses `window.__dm` with the THREE module, men, solids, the camera, `tick` and `render`) and a `?demo&manual&mute` mode with a stepped clock, so tests drive exact frames.
- **Code notes** go in `/* */`, never as a `//` added mid-line (it silently deletes the rest of a packed line).

## 4. Pipelines Built (In The Dead Man's Hand Repo)

- `tools/mixamo/export_for_mixamo.py`: background Blender; strips the old rig and stray socket markers and writes an FBX for upload.
- `tools/mixamo/build_outlaw.py -- <rigged fbx> <old glb> <out glb>`: renames Mixamo bones to the game's names, restores the original material, runs the matched-quality pass (target about 13,500 triangles) and exports the GLB.
- `tools/retarget/retarget.js`, `rt_mix.html`, `rt_ual.html`: clip transfer, now including finger bones. Sample at `min(t, duration - 1e-3)` to avoid the wrap.
- Blender always runs in the background through the launcher, never blocking inside Jacob's open Blender.

## 5. Process

- **Visual Editor loop:** capture 4-second bursts (bot run, 720x405), check them on contact sheets, pin your own marks, create the review artifact, read Jacob's comments with `db_list`, decode the circled frame and draw his ellipse on it before guessing what he means, fix, re-capture the same spots as the next review.
- **Verify by watching:** rule tests and still frames don't prove a build is fine. Say plainly what was watched at real speed and what wasn't.
- Ship tested updates without asking, with the live link and a list of what changed.
