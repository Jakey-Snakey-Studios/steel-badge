# Steel Badge Credits

Steel Badge is an original game: its name, characters, story, stages, palette and logo are our own. It borrows only the light-gun genre's conventions.

## Models
- Harbour props (assets/harbor/props): Poly Haven (polyhaven.com), CC0, decimated to small GLBs with 128-256 px maps in background Blender: barrel_03, Barrel_01, cardboard_box_01, old_tyre, metal_jerrycan, security_light, utility_box_01, metal_trash_can, plastic_crate_02, industrial_pastic_container, propane_tank, steel_frame_shelves_01, hand_truck, lifebuoy, ocean_buoy, power_box_01, portable_generator, concrete_road_barrier, hanging_industrial_lamp.
- Harbour textures (assets/harbor/tex, built by tools/harbor_tex.py, 512-2048 px WebP since 0.3.0): photo bases from ambientCG (ambientcg.com), CC0: Concrete034, Concrete036, Concrete047A, Asphalt022, CorrugatedSteel009, Metal038, PaintedPlaster001, MetalPlates006, MetalPlates013, MetalWalkway010, Planks037A, Bricks105, Rust009, Fence007A, Facade012, Facade021A, Facade024A; and Poly Haven (CC0) brown_planks_05. All signage, container livery, lettering, sky, sea and skyline are drawn by that script (our own names: Port Halcyon, Halcyon Freight, Meridian Star, Kestrel Lines, Orca Bay, Sunreach, Pelican Cargo, Sunwave Cola).
- The guard hut, doors, guard and boss armour (0.3.0) are modelled in code too.
- The quay, gate, containers, warehouse, cranes, pier and the ship are modelled in code (src/harbor.js) with mapped UVs on those textures.
- The cast in play (assets/cast/mx, 0.4.0): Adobe Mixamo characters (mixamo.com, royalty-free for games): Joe, Josh, Leonard, David, Alex, Swat, Swat Guy, Pete, Brian, Lewis, Roth, Kate and Megan, cut down by tools/cast/build.py --arcade.
- New crooks (assets/cast/mx/thug_balaclava, thug_mohawk, thug_dealer, thug_masked, 0.6.0): Sketchfab models, CC BY 4.0, auto-rigged on Mixamo and rebuilt by tools/cast/build.py --mx:
  - Balaclava robber: "Enemy1" by DJMaesen (@bumstrum), https://sketchfab.com/3d-models/b7fc02917e0348f49f5290aaa34cafdb
  - Mohawk thug: from "Thugs" by DJMaesen (@bumstrum), https://sketchfab.com/3d-models/ee6139403e5c4840a93c63b66340a781
  - Tattooed dealer: "Gangster Dealer Musculo" by entropy9ine, https://sketchfab.com/3d-models/1eed0758ec3d45a7ae5613db8b59eb7b
  - Masked gangster: "Gangster Rigged" by syedabbas0815, https://sketchfab.com/3d-models/50c36a68a24f49b9bf5b85a4b4015fbf
- The earlier cast (assets/cast, 0.2.0, kept for the tools): Sketchfab models, rebuilt by tools/cast/build.py onto one shared skeleton (decimated to about 2,300 to 7,000 triangles, textures up to 1024 px since 0.3.0, clothing tinted in game). All CC BY 4.0:
  - Crooks and the boss: "RTS Mercenaries 1 (CC0)" by britdawgmasterfunk, https://sketchfab.com/3d-models/280b03056863466798bcd92dd012432f (four mercenaries; rigged by us).
  - Syndicate suits: "Man Dressed In Suit" by 3d-character-br, https://sketchfab.com/3d-models/ae103052b58a450397f42a189aa726b7, and "Boss Mafia Man character" by Ghulam.Rasool.Blouch, https://sketchfab.com/3d-models/3bdb67fd567546f3bf22ada378fe8356 (rigged by us).
  - Dock worker / hostage: "Prisoner Hostage Low Poly Character" by 00amza, https://sketchfab.com/3d-models/dae7e2ff73cd4ece8d7655d1f4fcbb1b.
  - Civilians: "Female Business Casual 3D Character Model" by sthaarpit, https://sketchfab.com/3d-models/6bdc7ad99b65409cae25cebacebc18ec, and "avatar-full-body-female-ready-player-me" by yhomi, https://sketchfab.com/3d-models/50ad36d3409c4cea804a3f583e3b3acf.
- Character animation: Mixamo (Adobe, royalty-free): Pistol Handgun Locomotion Pack, Climbing A Rope (the SWAT rope slide, 0.8.4), a swagger walk and a goalkeeper overhand throw (0.8.6), Pistol Extras, Pro Rifle Pack deaths, Pro Magic Pack hit reactions, deaths and civilian locomotion, a boxing head-hit; retargeted onto the cast by tools/cast/build.py. The surrender and cower poses are authored in that script.
- Pistol and revolver (the crooks' guns): Ultimate Gun Pack by Quaternius, CC0 (assets/people/pistol_1.glb, revolver_1.glb).
- The cop's gun in play (assets/fp/lfg.glb, 0.8.1): "Cyberpunk pistol" by asdasd1211, CC BY 4.0, Sketchfab: https://sketchfab.com/3d-models/0b48d054203745599033fa2864d1b9bc (resized, textures cut to 1K-2K WebP).
- The earlier hands and pistol (assets/fp/fp_hands.glb, 0.5.1 to 0.8.0, no longer loaded): "FPS pistol animations" by Cransh (@ccransh), CC BY 4.0, Sketchfab: https://sketchfab.com/3d-models/fps-pistol-animations-0d7a343dcb6f401197a73c91aee93f6d (textures reduced to 1024 px).
- The earlier cop's pistol (assets/fp/fp_pistol.glb): "M1911 Pistol" by MaX3Dd, CC BY 4.0, Sketchfab: https://sketchfab.com/3d-models/6fd5b49b34fe4af796e930401cff15f6 (scaled, textures cut to 1K WebP).
- The cop's arms and hands: the studio's own avatar (Jacob Character, Meshy scan re-rigged on Mixamo), posed with Mixamo's Pistol Handgun Locomotion Pack idle and fitted to the pistol by tools/fp/build_fp.py.

- Vehicles (assets/harbor/cars, 0.8.0; textures cut to 1K WebP by tools/vehicles.mjs), all CC BY 4.0, Sketchfab:
  - Van: "Mercedes Benz Sprinter 2006" by Max (@Max-5532), https://sketchfab.com/3d-models/mercedes-benz-sprinter-2006-f69de1315bb049c8946d57f6006acd73
  - The gang's car: "Range Rover Evoque" by minghauLoh (@minghau), https://sketchfab.com/3d-models/range-rover-evoque-e0bb09118ab84fe0a0530bd0df2fd74a
  - Police car: from "Generic civil service vehicles pack" by Comrade1280, https://sketchfab.com/3d-models/generic-civil-service-vehicles-pack-8ff2a13f30914932a70c7950cfa58465
- Arms crates, tool crates, first-aid box and bottle (0.8.0): Poly Haven, CC0. Sky (sky2.webp): Poly Haven "Kloofendal 48d Partly Cloudy", CC0. Relief and roughness maps: ambientCG and Poly Haven, CC0 (tools/harbor_pbr.py).

## Effects
- Particle sprites and the scorch and smoke decals: Kenney Particle Pack and explosion sheets (kenney.nl), CC0 (assets/fx, assets/fx2).
- Muzzle flash: "Machine Gun Muzzle Flash Test effect" by maxi.ariani, CC BY 4.0, Sketchfab: https://sketchfab.com/3d-models/machine-gun-muzzle-flash-test-effect-b96c7578853a4fa98c7893aa8f777636. Cut into a 4x4 atlas (assets/fx3/muzzle_star.webp).

## Sound Effects
All recorded, from the Sonniss GDC Game Audio Bundles in Jacob's Game Assets library (royalty free): Pole Position (Desert Eagle .44 for the pistol, Warfare 2, Lynx 50 shells, Metal Hit Sweeteners), Dramatic Cat (magazine and slide), BluezoneCorp (Stone Impact), Mechanical Wave (Metal, Glass), Justsoundeffects (ricochets), Sonic Bat (Videogame Foley II), Chupapsound (Traffic In Paris ambience), 344 Audio (Air Designed), Rescopic Sound (User Interaction).

- 0.8.0 set pieces: DavidDumais Explosion SFX Pack (drums, car, wood crash), Mechanical Wave Glass (bottle), InMotionAudio UK Police Vehicle (van door), all Sonniss GDC; tyre squeal: "Chrysler tire squeal" by audible-edge, Freesound 71737, CC0.
- 0.8.13 bullet strikes (Freesound, CC0): "bullet impacts" by pushkin (144444, steel), "bullets hit" by Woodingp (116645, concrete), "bullet hits the car" by BorekPL (399550).
- 0.12.0 powered rounds: the ammunition box is Poly Haven's ammo_box (CC0). Sounds (Sonniss GDC): BluezoneCorp Sci Fi Weapon (High-Ex, Ricochet) and High Voltage (lightning), Pole Position Lynx 50 (Armour Piercing), Rescopic Sound Sci-Fi Energy Weapons (Stun Arc, loading), 344 Audio Elemental Palette (Incendiary).
- 0.11.0 skylight: Mechanical Wave Glass (break) and BluezoneCorp Alien Tripod (falling glass), Sonniss GDC. Officer relief and shine maps: Mixamo's Vanguard. Walnut, marble, deposit boxes, badge and rotor blur: tools/polish_tex.py, the walnut, marble, badge and boxes drawn by it; carpet tiles from ambientCG Fabric086 (CC0); framed prints from Poly Haven's sunset_jhbcentral (CC0).
- 0.10.0 Reflex: the officer is Mixamo's Vanguard; dives from the Soccer Game Pack (goalkeeper diving save, soccer tackle) and the rifle dive roll (Adobe Mixamo). Sounds: Mechanical Wave Cinematic Feel, Rescopic Sound Distinct Whooshes (Sonniss GDC).
- 0.9.0 Tower Siege: lift doors: Doex Studio Qantum UI; lift motor: Pole Position The Vehicle Doors and More Library; lift bell: Mechanical Wave Sound Effects Collection; rotors: the engine loop prepared for Bunker Zero from the same bundles, pulsed at 10 beats a second (stand-in until a real helicopter recording). All Sonniss GDC.
- 0.8.14 ricochets (Freesound, CC0): "ricochet" by cedarstudios (148840), "22 caliber gunfire with ricochet" by C-V (523404).

## Music
- Gustav Holst, "Mars, the Bringer of War" from The Planets, performed by the United States Air Force Heritage of America Band (public domain recording, Wikimedia Commons). Placeholder until Jacob picks licensed tracks (see BACKLOG.md).

## Code
- three.js, MIT licence (lib/THREE-LICENSE.txt). Engine forked from the studio's Dead Aim light-gun game.

## Typeface
- Sofia Sans Extra Condensed (0.9.1, test page), SIL Open Font License, `fonts/OFL-Sofia-Sans.txt`.
- IBM Plex Sans Condensed SemiBold (0.14.1, small text), SIL Open Font License, `fonts/OFL-IBMPlex.txt`.
- Shared explosions, fire and smoke (assets/fxs, lib/jsm/jss-fx.js, the studio's own effects code): Unity Labs VFX flipbooks, CC0.
