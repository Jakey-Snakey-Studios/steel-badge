# Steel Badge: Final Plan To 1.0

Jacob, Dec 23, 2026: "get a final plan and push through to the end. We need a fair amount of total play time to make this game feel complete. The gun: create powerups for random enhanced bullets ... several powered up shot types to help move the gameplay."

## Where It Stands
Measured with the bot (perfect aim, no waiting): Episode 1 takes 2:16 and Episode 2 takes 2:41, 125 enemies in all. That is about 5 minutes of clean play. A real player is slower, but it's still a demo's length.

## Target
A first run of 35 to 45 minutes, start to credits, with reasons to go again. Bot time to aim for: 20 minutes over all episodes. Every step below is measured with tools/qa/fullrun.mjs and written in the table.

| | Now (bot) | At 1.0 (bot) |
|---|---|---|
| Episode 1: Harbor Run | 2:16 | 4:00 |
| Episode 2: Tower Siege | 2:41 | 4:00 |
| Episode 3: Midnight Line | - | 4:30 |
| Episode 4: Meridian Point | - | 5:00 |
| Two bonus cases (monsters, visitors) | - | 1:30 each |

## Steps, In Order
Each goes to the test page when it passes its checks.

1. **0.12 Powered rounds.** Six shot types that drop at random, used by every later episode. No extra buttons: shoot the box, and the gun loads it.
2. **0.13 Episode 3, Midnight Line.** Elevated station, on and through a moving train, tunnel, rail yard. Boss: an armoured truck. Men on the roofs and on a second train alongside.
3. **0.14 Episode 4, Meridian Point.** Island refinery: jetty, pipe yard, control room, flare deck, the leader's office. Boss: the syndicate leader, three stages.
4. **0.15 Longer Episodes 1 and 2.** One new stop and a mid-boss each. Episode 1: the ship's deck. Episode 2: the server floor. One fork per episode, chosen by shooting a sign, so a second run differs.
5. **0.16 Bonus cases.** Two short unlockable stages from Jacob's ideas: a monster night and neon-beam visitors with saucers.
6. **0.17 Reasons to replay.** Ranks and best scores saved per episode, episode select, Hard mode, top 10 with initials.
7. **0.18 Cabinet layer.** Attract mode, coin and start keys, two players, calibration (docs/cabinet-layer.md).
8. **1.0.** Full review pass, frame rate check on the RTX and the cabinet, music chosen, Jacob's sign-off.

## Powered Rounds (0.12)
Working names; names are Jacob's call.

| Round | Shots | What it does | Best against |
|---|---|---|---|
| High-Ex | 6 | Explodes where it lands, throws down everyone near it | Groups behind cover |
| Incendiary | 8 | Sets a man alight; it spreads to men close by | Tight groups |
| Armour Piercing | 8 | Goes through cover, plates and everyone in line | Guards, bosses |
| Ricochet | 8 | Jumps on to three more men, even off a wall | Spread-out men |
| Stun Arc | 8 | Lightning takes up to four men, who drop their guns and give up | Disarm bonus |
| Triple Shot | 10 | Three rounds at once, each finding its own man | Rushers |

Rules: the first box drops on the fourth takedown, then one every 7 to 10. All six come up before any repeats. A box hangs in the air for 6 seconds. Powered shots need no reload and leave a full magazine. Bosses shake one loose every 14 hits. Powered rounds never spread to a civilian.
