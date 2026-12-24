# Episode 3: Midnight Line (Layout, Waves, Script)

Status: design, Dec 23, 2026. Not built. Night, light rain, sodium lamps and neon. Hard. Working names; names are Jacob's call.
Goal: 4:30 bot time, about 8 minutes for a player, seven stops. Built like Episode 2: its own world 800 m east (`ox: 800`), x from the track's centre line, the rail runs toward -z.

## Story
The syndicate loads the vault's haul on the last elevated train of the night. Vance boards it as it pulls out, fights to the front, stops it in the yard, and meets the armoured truck sent to collect.

## How The Train Moves
The train stands still and the city moves: a looping strip of track, girders, lamps and building fronts slides past the windows (three depths, the nearest fastest). The cop's rail, cover, hit tests and entrances stay ordinary fixed coordinates, so every existing check still works. Lamps sweep light through the car once per girder. Sway is a small camera roll, off when Reduce Motion is on, and never moves the crosshair.

## Sizes
Car: 15.6 m long, 2.7 m wide inside, 2.1 m headroom, 0.8 m between cars. Marks inside a car stay within x -0.9 to 0.9; seats (0.45 m high) are the only cover. Any realistic subway car can be scaled to this. Until one is approved, build with plain boxes at these sizes and do not show it.

| Zone | z from | z to | What it is |
|---|---|---|---|
| A Station | 60 | 20 | Stairs up, ticket hall gates, open platform with a canopy |
| B Car 1 | 18 | 2.4 | Boarded at the platform; doors close behind the cop |
| C Car 2 | 1.6 | -14 | Lights out, lit only by the passing lamps |
| D Flatcar | -14.8 | -30.4 | Open air, crates, a second train alongside at x 4.2 |
| E Tunnel, Car 3 | -31.2 | -46.8 | Tunnel wall on both sides, strip lights strobing |
| F Rail yard | -50 | -84 | Train stopped: sidings, freight cars, signal box, floodlights |
| G Depot gate | -88 | -112 | The boss's ground: open yard, two loading docks |

## Stops And Waves
Kinds: t thug, s suit, g guard, b firebomber. "Heavy" is the surge wave that drops a powered round.

| Stop | Wave 1 | Wave 2 | Wave 3 | Heavy | New idea |
|---|---|---|---|---|---|
| Ticket Hall | 3t | 2t 1s | 2s 1g | 3t + 2s 1g | Gates as low cover |
| Platform | 2t 1s | 2t 1b | 2g 1s | 3t + 2g 1s | Men step off the standing train |
| Car 1 | 2t | 2s 1t | 1g 2t | 2t + 1g 1s | Tight and close: one at a time down the aisle |
| Car 2, Lights Out | 2t | 2s | 1g 2s | 2s + 2g | Seen only as the lamps pass; every man's ring still shows, so it is fair |
| Flatcar | 3t across | 2s 1b across | 2g rope | 3t across + 2g rope | Shoot across to the other train as it draws level, then falls back |
| Rail Yard | 3t | 2s 1g | 2t 1b 1g | 3t + 2g 1s | Shoot the coupling pin to roll a freight car over a group |
| Depot Gate | boss | | | | The armoured truck |

About 78 men before the boss. No more than six up at once.

## Boss: The Armoured Truck
Works like the gunship: parts with their own health, 100 points in all.
1. **Rolls in.** Headlights, stops side on. Two firing ports open in turn; the ring shows on the open port. Shoot it shut.
2. **Ram.** It backs off and charges; its radiator glows. Enough hits stop it short, otherwise it costs a badge. Fair warning: 2.6 s.
3. **Half health: back doors.** Four men pile out, then a roof gun rises. Jam the gun to stagger it.
4. **Down.** Tyres go, it slews into a dock and burns. The rest of the crew give up.

Powered rounds: High-Ex and Armour Piercing do extra to the plates; Stun Arc stalls the engine and shortens a ram.

## Needs
- Subway car inside and outside, and an armoured truck: found, waiting for Jacob's yes.
- Library already has: chain-link fence, factory front, roller shutters, street lamps, utility boxes, floodlights, crates, generator, freight containers.
- Recorded sounds to find in the library first: train rumble loop, rail clack, brakes, doors, horn, diesel engine.

## Build Order
1. World with plain boxes, route and waves; `entrance.mjs` and `fullrun.mjs` with EP=3.
2. Moving city and lamp sweep; frame rate check.
3. Real models, textures, rain and light.
4. Boss, then review recording.
