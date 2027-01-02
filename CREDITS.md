# Steel Badge Credits

Steel Badge is an original game: its name, characters, story, stages, palette and logo are our own. It borrows only the light-gun genre's conventions.

## Models
- 0.21.0 ammo pickups (assets/harbor/props/mag44.glb, mag12.glb), cut out and resized by tools/mag_models.py: the magazine and cartridge of the Desert Eagle by ELIZION, CC BY 4.0, https://sketchfab.com/3d-models/cabde59f5cf24effaf80536e35d04e95; the magazine of the Saiga-12 by 42manako, CC BY 4.0, https://sketchfab.com/3d-models/2f2cce6204f14a9e8f7812141e8d63a4. The other two are Poly Haven's ammo_box and metal_jerrycan, CC0.
- 0.21.0 sounds (tools/heavy_sfx.py): Magnum and Buckshot from Pole Position's Desert Eagle .44 and Franchi SPAS-12 recordings; the blow under each hit from Gamemaster Audio's Punch Sound Pack (Sonniss GDC).
- Harbour props (assets/harbor/props): Poly Haven (polyhaven.com), CC0, decimated to small GLBs with 128-256 px maps in background Blender: barrel_03, Barrel_01, cardboard_box_01, old_tyre, metal_jerrycan, security_light, utility_box_01, metal_trash_can, plastic_crate_02, industrial_pastic_container, propane_tank, steel_frame_shelves_01, hand_truck, lifebuoy, ocean_buoy, power_box_01, portable_generator, concrete_road_barrier, hanging_industrial_lamp.
- Harbour textures (assets/harbor/tex, built by tools/harbor_tex.py, 512-2048 px WebP since 0.3.0): photo bases from ambientCG (ambientcg.com), CC0: Concrete034, Concrete036, Concrete047A, Asphalt022, CorrugatedSteel009, Metal038, PaintedPlaster001, MetalPlates006, MetalPlates013, MetalWalkway010, Planks037A, Bricks105, Rust009, Fence007A, Facade012, Facade021A, Facade024A; and Poly Haven (CC0) brown_planks_05. All signage, container livery, lettering, sky, sea and skyline are drawn by that script (our own names: Port Halcyon, Halcyon Freight, Meridian Star, Kestrel Lines, Orca Bay, Sunreach, Pelican Cargo, Sunwave Cola).
- The guard hut, doors, guard and boss armour (0.3.0) are modelled in code too.
- The quay, gate, containers, warehouse, cranes, pier and the ship are modelled in code (src/harbor.js) with mapped UVs on those textures.
- The cast in play (assets/cast/rb, 0.19.0): Microsoft Rocketbox avatar library, MIT licence, https://github.com/microsoft/Microsoft-Rocketbox (Male_Adult_03, 07, 09, 10, 11, 18, 20; Business_Male_01, 04, 05; Delivery_Male_01; Police_Male_02, 04; Police_Female_01; Military_Male_04), put on the game's skeleton by tools/cast/build.py --rb. Moves: Adobe Mixamo.
- The cast before that (assets/cast/mx, 0.4.0 to 0.18.1): Adobe Mixamo characters (mixamo.com, royalty-free for games): Joe, Josh, Leonard, David, Alex, Swat, Swat Guy, Pete, Brian, Lewis, Roth, Kate and Megan, cut down by tools/cast/build.py --arcade.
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
- The Visitors (assets/visit): "Grey Alien idle" by ShaxerTakkuY, CC BY 4.0, Sketchfab, put on the game's skeleton and clips by tools/cast/build.py: https://sketchfab.com/3d-models/4983ac47fa674c1e8e9230c8afa4546e
  - the saucers: "ufo" by SilkTouch (https://sketchfab.com/3d-models/69d734ec27f3465ab6a7e1136b137ad6), "UfoV2" by Batuhan13 (https://sketchfab.com/3d-models/3e10fb1b912f4b0faee6e1ea21409a4f) and, for the mothership, "UFO" by Manicartes (https://sketchfab.com/3d-models/bde2b36bbabc4348ae2a83b9ddda4ef8); also in the folder, no longer shown: "Bob Lazar Ufo" by Batuhan13 (https://sketchfab.com/3d-models/75f488cec00e4dc88b7d6bc5867cdaef); all CC BY 4.0
  - inside the ship: "Modular SciFi MegaKit" by Quaternius, CC0: https://quaternius.com
- Midnight Line (assets/line, 0.16.0), all CC BY 4.0, Sketchfab, cut down by tools/line_assets.mjs:
  - the train: "Subway Car" by crow (crow.bite): https://sketchfab.com/3d-models/16099d2bf71c4e0698a119879eae55f9
  - the second train: "Subway Car (R62A)" by Subin (subink), posters blanked: https://sketchfab.com/3d-models/eeccd33aab144e76937c1ebdbc1faa74
  - the armored truck: "BOPE Caveirao armored truck" by 42manako, repainted without its police markings: https://sketchfab.com/3d-models/e3616909ddc644249d50396c3bc2c8cf
  - bench, bin, utility boxes, fence, shutter and lamp: Poly Haven (CC0); surfaces: ambientCG and Poly Haven (CC0); signs and neon drawn by tools/line_tex.py.
- Meridian Point (assets/point), cut down by tools/point_assets.mjs, CC BY 4.0, Sketchfab:
  - the boats: "Patrol Boat PBR MK2" by Savy (@SavyTheCreator): https://sketchfab.com/3d-models/dbd87172b2934063aa93ffd0c6f85750
  - the gunship: "Heavy VTOL Gunship" by kirikom9000: https://sketchfab.com/3d-models/86d336e0fa6f40329de8cda4a71d8a17
  - the crane: "Tower Crane" by Chamodp: https://sketchfab.com/3d-models/49851dc7a51b43bda6aea06856c26a85
  - scaffolding: "Modular Scaffolding Pack" by fdgasd7: https://sketchfab.com/3d-models/8a072763269f4fdc95eb283a9bc7a88f
  - pipes, facade, pier, fire escape, desk, floodlights, buoy and the storm sky: Poly Haven (CC0); screens drawn by tools/point_screens.py.

## Sound Effects
All recorded, from the Sonniss GDC Game Audio Bundles in Jacob's Game Assets library (royalty free): Pole Position (Desert Eagle .44 for the pistol, Warfare 2, Lynx 50 shells, Metal Hit Sweeteners), Dramatic Cat (magazine and slide), BluezoneCorp (Stone Impact), Mechanical Wave (Metal, Glass), Justsoundeffects (ricochets), Sonic Bat (Videogame Foley II), Chupapsound (Traffic In Paris ambience), 344 Audio (Air Designed), Rescopic Sound (User Interaction). Added in 0.15.0 (cut and layered by tools/sfx_pass.py): Pole Position (Desert Eagle .44 near, 65 m and magazine takes; Indoor Gun Acoustics 2 Glock 17; Warfare 2 RPG), BluezoneCorp (Sci Fi Weapon, Steampunk Weapon, Tiny Gears), 344 Audio (Cinematic Fight), Justsoundeffects (Melee Weapons), DavidDumais (Explosion SFX Pack), Doex Studio (Qantum UI); boot landings also use Thimras metal footsteps (CC0).

- 0.8.0 set pieces: DavidDumais Explosion SFX Pack (drums, car, wood crash), Mechanical Wave Glass (bottle), InMotionAudio UK Police Vehicle (van door), all Sonniss GDC; tyre squeal: "Chrysler tire squeal" by audible-edge, Freesound 71737, CC0.
- 0.8.13 bullet strikes (Freesound, CC0): "bullet impacts" by pushkin (144444, steel), "bullets hit" by Woodingp (116645, concrete), "bullet hits the car" by BorekPL (399550).
- 0.12.0 powered rounds: the ammunition box is Poly Haven's ammo_box (CC0). Sounds (Sonniss GDC): BluezoneCorp Sci Fi Weapon (High-Ex, Ricochet) and High Voltage (lightning), Pole Position Lynx 50 (Armour Piercing), Rescopic Sound Sci-Fi Energy Weapons (Stun Arc, loading), 344 Audio Elemental Palette (Incendiary).
- 0.11.0 skylight: Mechanical Wave Glass (break) and BluezoneCorp Alien Tripod (falling glass), Sonniss GDC. Officer relief and shine maps: Mixamo's Vanguard. Walnut, marble, deposit boxes, badge and rotor blur: tools/polish_tex.py, the walnut, marble, badge and boxes drawn by it; carpet tiles from ambientCG Fabric086 (CC0); framed prints from Poly Haven's sunset_jhbcentral (CC0).
- 0.10.0 Reflex: the officer is Mixamo's Vanguard; dives from the Soccer Game Pack (goalkeeper diving save, soccer tackle) and the rifle dive roll (Adobe Mixamo). Sounds: Mechanical Wave Cinematic Feel, Rescopic Sound Distinct Whooshes (Sonniss GDC).
- 0.9.0 Tower Siege: lift doors: Doex Studio Qantum UI; lift motor: Pole Position The Vehicle Doors and More Library; lift bell: Mechanical Wave Sound Effects Collection; rotors: the engine loop prepared for Bunker Zero from the same bundles, pulsed at 10 beats a second (stand-in until a real helicopter recording). All Sonniss GDC.
- 0.8.14 ricochets (Freesound, CC0): "ricochet" by cedarstudios (148840), "22 caliber gunfire with ricochet" by C-V (523404).
- 0.17.0 The Visitors (Sonniss GDC): Rescopic Sound Sci-Fi Energy Weapons (beam), BluezoneCorp Alien Interface (blink, charge) and Alien Tripod (hits), Chupapsound Essential Scifi (saucer passing, lifting beam), InMotionAudio Electromagnesis (saucer hum), DavidDumais Robotic Creatures (growl).
- 0.16.0 Midnight Line: carriage interior, wheel clicks and coupling from Red Library, Trains And Horses (CC0); passing train with horn by FunWithSound (Freesound 593092, CC0); thunder (Freesound 237732, CC0); truck engine: DavidDumais ATV Arctic Cat, slowed (Sonniss GDC).

## Music
- Gustav Holst, "Mars, the Bringer of War" from The Planets, performed by the United States Air Force Heritage of America Band (public domain recording, Wikimedia Commons). Placeholder until Jacob picks licensed tracks (see BACKLOG.md).

## Code
- three.js, MIT licence (lib/THREE-LICENSE.txt). Engine forked from the studio's Dead Aim light-gun game.

## Typeface
- Sofia Sans Extra Condensed (0.9.1, test page), SIL Open Font License, `fonts/OFL-Sofia-Sans.txt`.
- IBM Plex Sans Condensed SemiBold (0.14.1, small text), SIL Open Font License, `fonts/OFL-IBMPlex.txt`.
- Shared explosions, fire and smoke (assets/fxs, lib/jsm/jss-fx.js, the studio's own effects code): Unity Labs VFX flipbooks, CC0.

### 0.19.0, Episode 1
Lines to add to CREDITS.md for Episode 1's polish (all CC0, no credit required, listed because the studio lists everything).

- Ship deck, warehouse floor and warehouse end wall (assets/harbor/tex deck, wh_floor, wh_in): metal_plate_02, concrete_floor_worn_001, factory_wall, Poly Haven (polyhaven.com), CC0.
- Ship bulwark (assets/harbor/tex bulwark): MetalPlates013, ambientCG (ambientcg.com), CC0.
- Far city on the horizon (assets/harbor/tex/skyline.webp): buildings cut out of the rooftop panorama sunset_jhbcentral, Poly Haven (polyhaven.com/a/sunset_jhbcentral), CC0, laid out in our own order.
- Office blocks across the harbour (assets/tower/tex fac_b, fac_c, shared with Episode 2): Facade022A, Facade023A, ambientCG, CC0.
- Factory fronts, warehouse pipe and roof units (assets/harbor/props front, pipe, roofac.glb): cut small from Modular Factory Facade, Modular Industrial Pipes 01 and Exterior Aircon Unit, Poly Haven, CC0.
- Fire main on the ship and warehouse shutters: Modular Pipes and Roller Shutter Door, Poly Haven, CC0 (the files Episodes 4 and 3 already ship).
- Sharper copies of eight harbour props (assets/harbor/props *_hd.glb): concrete_road_barrier, utility_box_01, portable_generator, metal_trash_can, old_tyre, metal_jerrycan, cardboard_box_01, security_light, Poly Haven, CC0.
- Tank shell without a number and the No. 1 to No. 6 sheet (assets/harbor/tex tank0, tanknos): Metal038, ambientCG, CC0; Halcyon Fuel is our own name.

### 0.19.0, Episode 2

- Poly Haven (polyhaven.com), CC0, cut down by `node tools/tower_assets.mjs polish`: exterior_aircon_unit (aircon_a, aircon_b), modular_airduct_rectangular_01 (ductkit), modular_metal_gutter (gutter), security_light (walllamp), modular_street_seating (bench), shrub_02 (shrub), fern_02 (fern), potted_plant_01 and potted_plant_02 (pottall, potlow: lighter cuts of the plants already used).
- Poly Haven, CC0: forest_ground_04, https://polyhaven.com/a/forest_ground_04 (assets/tower/tex/soil*.webp, built by tools/tower_tex.py).
- Harbor Run, ship's funnel, mast and hook block (assets/harbor/props/ship.glb): cut from "Cargo Ship" by hungry_drifter, CC BY 4.0, modified, https://sketchfab.com/3d-models/b7c97df584824ca682d26daabf401f87
- Office chair, desk phone, paper trays and file stacks (officechair, deskset): "Retro Office Props" by YJ_, CC BY 4.0, https://sketchfab.com/3d-models/65e47619f5114df89fd26db1fa7f9d7f (cut down; the chair's leather recoloured to charcoal).
- Lobby sofas (sofa): "Chesterfield Sofa (GameReady PBR)" by Mark Peters, CC BY 4.0, https://sketchfab.com/3d-models/cfeec5fb0a694919aa3f40b64373bc6b (cut down).
- Also used from this game's own files: the harbour's brick texture and power_box_01 (already credited).

### 0.19.0, Episode 3
- Midnight Line, brick house fronts and depot wall (assets/line/props/front.glb): "Modular Factory Facade" by Poly Haven, CC0. https://polyhaven.com/a/modular_factory_facade
- Midnight Line, fire escapes (assets/point/props/escape.glb, shared with Meridian Point): "Modular Fire Escape" by Poly Haven, CC0. https://polyhaven.com/a/modular_fire_escape
- Midnight Line, drinks machine (assets/line/props/vending.glb): "Vending Machine" by AtTheSpeedOf, CC BY 4.0, Sketchfab, cut down and its brand art repainted: https://sketchfab.com/3d-models/af792a359ab24c6eaf1e8d98640f05a8
- Midnight Line, sawn tie ends (assets/line/tex/endgrain.webp): cut from the texture of "Woodpile" by apariciosilva3D, CC BY, Sketchfab: https://sketchfab.com/models/fcd5d5993be64ca38ef8ae2926574874
- Midnight Line, grey ribbed steel (corrg) and lit panes (win_e): ambientCG CorrugatedSteel005 and Facade017, CC0. https://ambientcg.com
- Midnight Line, platform benches (assets/tower/props/bench.glb, shared with Tower Siege): "Modular Street Seating" by Poly Haven, CC0. https://polyhaven.com/a/modular_street_seating

### 0.19.0, Episode 4

Under "Meridian Point (assets/point), cut down by tools/point_assets.mjs, CC BY 4.0, Sketchfab":

- the control room's computers (assets/point/props/pc.glb): "Retro Office Props" by YJ_, CC BY 4.0: https://sketchfab.com/3d-models/65e47619f5114df89fd26db1fa7f9d7f (monitor, case and keyboard only; badges painted out)

Now also used in this stage, already credited elsewhere (Poly Haven, CC0): ocean_buoy, security_light, hanging_industrial_lamp, steel_frame_shelves_01, lifebuoy, utility_box_01, portable_generator, exterior_aircon_unit, modular_factory_facade.

### 0.19.0, Episode 5

- Rooftop water tank (assets/visit/watertank.glb): the studio's own model from Dead Man's Hand, made with Meshy AI on Jacob's account; its ground and railway filler arm cut away by tools/visit_assets.mjs.
- Concrete barrier, second kind (assets/visit/barrier.glb): "Concrete Road Barrier 02" from Poly Haven, CC0: https://polyhaven.com/a/concrete_road_barrier_02
- Manhole cover (assets/visit/manhole.webp): "ManholeCover003" from ambientCG, CC0: https://ambientcg.com/a/ManholeCover003 (the maker's name and norms on the casting are covered by tools/visit_assets.mjs)

Already credited, now also used in Episode 5: ambientCG Facade021A, 022A and 023A (CC0), the outdoor air unit (Poly Haven exterior_aircon_unit, CC0), Tower Crane by Chamodp (CC BY 4.0), Patrol Boat PBR MK2 by Savy (CC BY 4.0), Subway Car (R62A) by Subin (subink) (CC BY 4.0).

Also reused: platform bench (assets/tower/props/bench.glb), "Modular Street Seating" by Poly Haven, CC0: https://polyhaven.com/a/modular_street_seating
- Meridian Point, storm sky (assets/point/tex/sky.webp): "Snow Field 2 (Pure Sky)" and "Belfast Sunset (Pure Sky)", Poly Haven, CC0, blended and graded by tools/point_sky.py: https://polyhaven.com/a/snow_field_2_puresky and https://polyhaven.com/a/belfast_sunset_puresky
- Meridian Point, boat foam (assets/point/tex/foam.webp): made by tools/point_foam.py from the harbour's own water picture.
- Meridian Point control room also uses Tower Siege's office chair ("Retro Office Props" by YJ_, CC BY 4.0) and its cabinets and fire extinguisher ("Modern Wooden Cabinet", "Drawer Cabinet", "Korean Fire Extinguisher 01", Poly Haven, CC0: https://polyhaven.com/a/modern_wooden_cabinet, https://polyhaven.com/a/drawer_cabinet, https://polyhaven.com/a/korean_fire_extinguisher_01).
- The Visitors, plates on the Core's dome and the mothership's hull (assets/visit/plates*.webp): ambientCG MetalPlates008, CC0: https://ambientcg.com/a/MetalPlates008
- Midnight Line, brushed train steel (assets/line/tex/brush*): ambientCG Metal054A, CC0: https://ambientcg.com/a/Metal054A
