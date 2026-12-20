# Steel Badge Design Notes

An original on-rails light-gun cop shooter with a mid-90s faceted low-poly arcade look. It is a genre homage: every character, story beat, stage, logo, palette and piece of music is our own. Built on a fork of the studio's Dead Aim (Nobody Leaves Hollis Street) light-gun engine.

## Pitch (Jacob approved Dec 20, 2026)
- Controls: FPS light gun. Mouse or light gun aims the crosshair, click fires, right-click or a shot off-screen reloads, and the camera sways slightly toward the aim. Tap on iPad.
- Rail: the camera stops for each shootout. Crooks pop out of doors, windows, cars and containers. A shrinking lock-on ring warns before each one fires.
- Rules: 5 lives with arcade continues. A hostage hit or a crook's shot costs a life. Shooting the gun out of a crook's hand earns a disarm bonus. Each episode ends with a rank for accuracy, disarms and time.
- Length: arcade format with three stages of rising difficulty plus a final stage. Each has 5 to 6 scenes and a boss, for about 40 minutes in all.

## Story: Port Halcyon Task Force vs. Black Meridian
Detectives Mara Vance and Theo Ruiz track an arms syndicate through the city.
1. Harbor Run (Easy): gun deal at the docks, then the warehouse, then the cargo ship. Boss: an armoured dock enforcer on a forklift rig.
2. Tower Siege (Medium): bank tower hostage takeover, lobby to the rooftop. Boss: an attack helicopter.
3. Midnight Line (Hard): elevated train chase, tunnel and rail yard. Boss: an armoured truck.
4. Meridian Point (Final): the syndicate's island refinery HQ. Boss: the syndicate leader.

## Impact Feel (Jacob's asks, Dec 20, 2026)
- He liked the genre's impact mechanics, which are a headline feature here: hit-location reactions (head snaps, shoulder spins, a knee drops, a gut doubles over), each with knockback and a short hit-stop.
- Multi-shots on dying crooks. Every bullet landing on a falling body adds a jolt and pushes it further, and scores a small juggle bonus.
- Bodies stay until their death animation has finished, lie a moment, then blink out, slowly at first and quicker at the end. They never vanish mid-fall.
- Impact strikes: a spark or blood puff at the hit point, a debris kick on cover, and a recorded impact sound.

## Look
- Faceted low-poly: flat-shaded models, bright daylight, saturated colours, short draw distance with haze, small blocky textures (64 to 128 px), and few shadows.
- Characters (0.3.0): realistic adult proportions with small textures (faces and clothes textured, about 2,300 to 7,000 triangles a person), never chibi or cartoon. Mercenaries, syndicate suits, dock workers and civilians from CC BY Sketchfab models on one shared skeleton, animated with retargeted Mixamo clips (see CREDITS.md and tools/cast). Clothing is tinted per spawn so a crowd never repeats. The harbour comes from Kenney's City Kit Industrial (containers, tanks, sheds).
- HUD: a chunky arcade font, a bullet row, badge icons for lives, and "RELOAD" flashing.

## Audio
Recorded and licensed only: weapons from the Game Assets audio library, and licensed music tracks shortlisted for Jacob to audition.
