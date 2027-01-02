/* No browser: what cabinet.js does with an X-Gunner, which shows up as a mouse AND as a game controller whose stick rests in the middle. node tools/qa/gunstick.mjs [cabinet.js] */
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const { createCabinet } = await import(pathToFileURL(path.resolve(process.argv[2] || path.join(import.meta.dirname, '../../src/cabinet.js'))).href);
let bad = 0; const ck = (n, ok, s) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'WRONG ') + n + (ok ? '' : '  ' + JSON.stringify(s))) };
function rig(axes = [0, 0, 0, 0], id = 'XGUNNER-P1 (Vendor: 1209 Product: 0001)') { const L = {}, aims = [], fires = [], pad = { id, index: 0, connected: true, mapping: '', axes, buttons: Array.from({ length: 14 }, () => ({ pressed: false, value: 0 })) };
  const env = { innerWidth: 1280, innerHeight: 720, performance, localStorage: { getItem: () => null, setItem() {} }, navigator: { getGamepads: () => [pad] }, addEventListener: (t, f) => (L[t] = L[t] || []).push(f) };
  const cab = createCabinet({ key: 't', test: true, state: () => 'play', joined: i => !i, aim: (i, x, y) => aims.push([i, Math.round(x), Math.round(y)]), fire: i => fires.push(i), reload() {}, pause() {} }, env); cab.idle = 0;
  const run = n => { for (let i = 0; i < n; i++) cab.poll(1 / 60) }, mouse = () => (L.pointermove || []).forEach(f => f({ isTrusted: true, movementX: 30, movementY: 5 })), press = b => { pad.buttons[b] = { pressed: true, value: 1 }; run(1); pad.buttons[b] = { pressed: false, value: 0 }; run(1) };
  return { pad, aims, fires, run, mouse, press } }
{ const r = rig(); r.mouse(); r.run(60); ck('a gun working as a mouse: its idle stick never moves the aim', !r.aims.length, { times: r.aims.length, to: r.aims[0] }) }
{ const r = rig([0, 0, 0, 0]); for (let i = 0; i < 60; i++) { r.pad.axes = [Math.sin(i) * .006, 0.004, 0, 0]; r.run(1) } ck('a trembling idle stick does not either', !r.aims.length, r.aims.length) }
{ const r = rig(); r.pad.axes = [0.5, -0.5, 0, 0]; r.run(2); ck('a gun working as a stick aims', r.aims.at(-1)?.join() === '0,960,180', r.aims.at(-1)); r.press(0); ck('and its trigger fires once', r.fires.length === 1, r.fires); r.pad.axes = [0, 0, 0, 0]; r.run(1); ck('and it can aim at the exact middle', r.aims.at(-1)?.join() === '0,640,360', r.aims.at(-1));
  r.mouse(); const n = r.aims.length; r.run(30); ck('the mouse takes over when it moves', r.aims.length === n, r.aims.length - n); r.pad.axes = [-0.5, 0, 0, 0]; r.run(1); ck('and the stick takes over again', r.aims.at(-1)?.join() === '0,320,360', r.aims.at(-1)) }
{ const r = rig(); r.mouse(); r.press(0); ck('one pull that arrives both ways is one shot', !r.fires.length, r.fires) }
console.log(bad + ' wrong'); process.exit(bad ? 1 : 0);
