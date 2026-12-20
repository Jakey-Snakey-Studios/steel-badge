// Loading Bay style frame from the retro demo kits (2 m grid). node tools/qa/frame_bay.mjs [res] [name]
import { execFileSync } from 'node:child_process'; import path from 'node:path';
const F = '/assets/retro/factory-kit/glb/', V = '/assets/retro/vehicles/glb/', H = '/assets/retro/people/glb/', G = '/assets/retro/firearms/glb/';
const it = [];
// yard outside, 4 m tiles
for (let x = -16; x <= 16; x += 4) for (let z = -6; z <= 14; z += 4) it.push([F + 'yard.glb', x, z, 0]);
// factory floor inside, 2 m cells
for (let x = -13; x <= 13; x += 2) for (let z = -11; z >= -25; z -= 2) it.push([F + 'floor_factory.glb', x, z, 0]);
// facade along z = -8: loading-bay walls 4 m wide, a shutter in each bay
const bays = [-12, -8, -4, 0, 4, 8, 12];
for (const x of bays) it.push([F + 'wall_bay.glb', x, -8, 0]);
for (const x of [-12, -8, -4, 4, 12]) it.push([F + 'shutter_roller.glb', x, -8, 0]);
it.push([F + 'shutter_roller.glb', 8, -8, 0, 'raise', 0, 0, 1.6]);
it.push([F + 'shutter_roller.glb', 0, -8, 0, 'raise', 0, 0, 9]);
for (const x of [-8, 0, 8]) it.push([F + 'bay_guards.glb', x, -7.4, 0]);
it.push([F + 'sign_bay_1.glb', 0, -7.85, 0]);
// interior shell: back wall, side walls (two storeys), ceiling
for (let x = -13; x <= 13; x += 2) for (const y of [0, 3]) it.push([F + 'wall_factory.glb', x, -26, 0, null, 0, y]);
for (let z = -9; z >= -25; z -= 2) for (const y of [0, 3]) { it.push([F + 'wall_factory.glb', -14, z, Math.PI / 2, null, 0, y]); it.push([F + 'wall_factory.glb', 14, z, -Math.PI / 2, null, 0, y]); }
for (let x = -13; x <= 13; x += 2) for (let z = -9; z >= -25; z -= 2) it.push([F + 'floor_factory.glb', x, z, 0, null, 0, 6, 0, Math.PI]);
// interior: racks, pallets, conveyor
for (const x of [-4, -2, 2, 4]) it.push([F + 'rack_loaded.glb', x, -18, 0]);
it.push([F + 'conveyor.glb', -1, -13, Math.PI / 2]); it.push([F + 'pallet_boxes.glb', 1.6, -11.5, 0.3]);
it.push([F + 'pallet_stack.glb', 6.5, -12, 0]);
// yard: pallets, truck, sedan, cones, tyres, cans
it.push([F + 'pallet_wrapped.glb', -2.6, -4.2, 0.15]); it.push([F + 'pallet_boxes.glb', -1.2, -4.6, -0.2]);
it.push([F + 'pallet_stack.glb', 3.0, -5.2, 0.4]); it.push([F + 'pallet_wrapped.glb', 9.6, -4.5, 0]);
it.push([V + 'pickup_red.glb', 7.6, -3.2, -0.3]);
it.push([V + 'sedan_rusted.glb', -8.8, 0.8, 0.55]);
it.push([V + 'tire_stack.glb', -5.2, -6, 0]); it.push([V + 'jerry_can.glb', -4.4, -6.2, 0.5]);
it.push([V + 'traffic_cone.glb', 2.2, 1.5, 0]); it.push([V + 'traffic_cone.glb', 3.6, 1.2, 0]); it.push([V + 'traffic_cone.glb', 5.0, 0.9, 0]);
it.push([V + 'fence_corrugated.glb', -16, -2, Math.PI / 2]); it.push([V + 'fence_corrugated.glb', -16, 2, Math.PI / 2]);
// people: crooks aim at the player, a hostage cowers in the open bay
const C = [0.4, 1.6, 1.6], P = '/assets/retro/firearms/glb/pistol.glb';
it.push([H + 'crook_suit_black.glb', 0.9, -7.9, -0.1, 'idle', 0, 0, 0, 0, [...C, P, 1]]);
it.push([H + 'crook_leather.glb', 4.6, -3.6, -0.4, 'idle', 0, 0, 0, 0, [...C, P]]);
it.push([H + 'crook_suit_grey.glb', -3.0, -5.6, 0.4, 'idle', 0, 0, 0, 0, [...C, P, 1]]);
it.push([H + 'civ_office.glb', -0.6, -8.9, 0.3, 'cower']);
const res = process.argv[2] || '384', name = process.argv[3] || 'bay';
execFileSync('node', [path.join(import.meta.dirname, 'look.mjs'), name, JSON.stringify(it), res, '[0.4,1.6,1.6,0.8,2.1,-8]', '60'], { stdio: 'inherit' });
