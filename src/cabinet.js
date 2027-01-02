// JSS Cabinet v1: the arcade cabinet layer for the studio's light gun games (docs/cabinet-layer.md). It knows nothing about any one game:
// it reads the guns, sticks, coin and start keys, and calls the game back. No imports, so it can be copied as it is.
//   const cab = createCabinet({ key, state, joined, busy, p1pad, start, join, pause, aim, fire, reload, attract, sound, notice, lost, held })
//   cab.poll(seconds) once a frame, before the game reads its own input; true when it has already dealt with a press (one that ended the show, or a Start), so the game must ignore it. Everything else is optional.
// state() 'title' | 'play' | 'pause' | 'cont' | anything else (menus, results, loading). joined(i) is player i (0 or 1) in the game and standing.
// Guns are read as gamepads with absolute axes (GUN4IR, Sinden and others have a joystick mode); a gun in mouse mode stays the game's own mouse input.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* four measured corners to the four corners of the screen (0..1): the 3x3 that also straightens a gun held off to one side. Null when the corners make no shape */
export function solveQuad(src, dst) { const A = []; for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]) }
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-9) return null; [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k] } }
  return A.map((r, i) => r[8] / r[i]).concat(1) }
export const mapQuad = (H, x, y) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w] };
/* which two of a gun's axes follow the aim: the one that changes most from left to right, and the one that changes most from top to bottom. shots: raw axes at top left, top right, bottom right, bottom left */
export function findAxes(shots) { const n = Math.min(...shots.map(s => s.length)); let bx = -1, by = -1, X = 0, Y = 0; for (let a = 0; a < n; a++) { const [tl, tr, br, bl] = shots.map(s => s[a]), h = Math.abs(tr + br - tl - bl) / 2, v = Math.abs(bl + br - tl - tr) / 2; if (h - v > X) { X = h - v; bx = a } if (v - h > Y) { Y = v - h; by = a } }
  return X > 0.15 && Y > 0.15 ? [bx, by] : null }
export const INSET = 0.1, CORNERS = [[INSET, INSET], [1 - INSET, INSET], [1 - INSET, 1 - INSET], [INSET, 1 - INSET]];
/* one gun's reading. cfg: { ax: [x axis, y axis], h: the 3x3, t: trigger, r: reload button }. Out: pointed off the screen */
export function readGun(axes, cfg) { const x = axes[cfg.ax[0]] || 0, y = axes[cfg.ax[1]] || 0, [u, v] = cfg.h ? mapQuad(cfg.h, x, y) : [(x + 1) / 2, (y + 1) / 2], ok = isFinite(u) && isFinite(v), out = !ok || u < -0.005 || u > 1.005 || v < -0.005 || v > 1.005 || Math.abs(x) >= 1 && Math.abs(y) >= 1; return { u: ok ? clamp(u, 0, 1) : 0.5, v: ok ? clamp(v, 0, 1) : 0.5, out } }
const GUNS = /gun4ir|sinden|x-?gunner|light ?gun|aimtrak|samco/i, DEF = { ax: [0, 1], h: null, t: 0, r: 1 };
/* fine near the middle of the stick, fast at full tilt: screen heights a second */
const stick = (x, y) => { const m = Math.hypot(x, y), dz = 0.15; if (m < dz) return [0, 0]; const n = Math.min(1, (m - dz) / (1 - dz)), v = 0.25 * n + 2 * n * n * n; return [x / m * v, y / m * v] };

export function createCabinet(opt, env = globalThis) {
  const doc = env.document, KEY = (opt.key || 'jss') + '_cab', call = (n, ...a) => opt[n] ? opt[n](...a) : undefined, W = () => env.innerWidth, H = () => env.innerHeight;
  /* mode: made for a cabinet (prompts for player 2, credits line). free: no coins. idle: seconds on the title before the demo; 0 turns it off */
  const set = { mode: false, free: true, border: false, idle: 60, credits: 0, guns: {} }; try { Object.assign(set, JSON.parse(env.localStorage.getItem(KEY) || '{}')) } catch (e) {}
  set.credits = clamp(set.credits | 0, 0, 99); set.idle = Number.isFinite(+set.idle) ? Math.max(0, +set.idle) : 60;
  /* a saved gun that makes no sense is forgotten rather than trusted */
  { const ok = c => c && typeof c === 'object' && Array.isArray(c.ax) && c.ax.length === 2 && c.ax.every(Number.isInteger) && (!c.h || Array.isArray(c.h) && c.h.length === 9 && c.h.every(Number.isFinite)); const g = set.guns; set.guns = {}; if (g && typeof g === 'object') for (const k in g) if (ok(g[k])) set.guns[k] = Object.assign({}, DEF, g[k]) }
  const save = () => { try { env.localStorage.setItem(KEY, JSON.stringify(set)) } catch (e) {} };
  const cab = { set, idle: set.idle, dev: [null, null], show: null }, prev = new Map(), pos = [[0.5, 0.55], [0.62, 0.55]], lastId = [null, null]; let idle = 0, showT = 0, turn = 0, swallow = 0, seq = null;
  /* an X-Gunner is a mouse and a controller at once, and while it aims as a mouse its stick rests in the middle. Read as an aim, that pulled the crosshair to the middle of the screen on every frame.
     So a gun's stick counts only once it moves, and a real mouse move takes the aim back. rest: where each stick stood when it was last not in use */
  const rest = new Map(), usesStick = (p, c) => { const at = c.ax.map(a => p.axes[a] || 0), r = rest.get(p.index); if (r === null) return true; if (at.every((v, k) => Math.abs(v - (r ? r[k] : 0)) < 0.02)) return false; rest.set(p.index, null); return true };
  const pads = () => { const l = env.navigator && env.navigator.getGamepads ? env.navigator.getGamepads() : [], o = []; for (const p of l) if (p && p.connected) o.push(p); return o };
  /* two guns of one make share a name, so the slot is part of it */
  const gid = p => p.id + '#' + p.index, isGun = p => !!set.guns[gid(p)] || p.mapping !== 'standard' && GUNS.test(p.id), cfgOf = p => set.guns[gid(p)] || DEF;
  const down = (p, i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > 0.35) };

  // ---------- coins and start ----------
  cab.canPay = (n = 1) => set.free || set.credits >= n;
  cab.pay = (n = 1) => { if (set.free) return true; if (set.credits < n) { call('notice', set.credits ? 'Insert Another Coin' : 'Insert Coin'); return false } set.credits -= n; save(); return true };
  cab.coin = () => { if (set.free) return; set.credits = Math.min(99, set.credits + 1); save(); call('sound', 'coin'); touch() };
  /* player i pressed Start */
  cab.press = i => { if (touch(true) || seq) return; const s = opt.state();
    if (s === 'pause') { call('pause'); return } if ((s === 'cont' || s === 'play' && !opt.joined(i)) && call('held', i)) return;
    if (s === 'play') { if (opt.joined(i)) call('pause'); else if (ready(i) && cab.pay()) opt.join(i) }
    else if (s === 'cont') { if (ready(i) && cab.pay()) opt.join(i) }
    else if (s === 'title' && !call('busy') && ready(i) && cab.pay(i ? 2 : 1)) opt.start(i) };   /* Start 2 on the title puts both men in: a coin each */
  /* back on the title nobody owns a controller; a gun keeps its place */
  cab.release = () => { if (cab.dev[1] !== null && !pads().some(p => p.index === cab.dev[1] && isGun(p))) { cab.dev[1] = null; lastId[1] = null } };
  /* player 2 needs something of his own to aim with */
  function ready(i) { if (!i || cab.dev[1] !== null) return true; const mine = call('p1pad') ?? -1, f = pads().find(p => p.index !== cab.dev[0] && p.index !== mine); if (f) { claim(1, f); return true } call('notice', 'Connect A Second Gun Or Controller'); return false }
  function claim(i, p) { cab.dev[i] = p.index; lastId[i] = p.id }

  // ---------- the show between games: demo, best scores, title, round again ----------
  const REEL = [['demo', 32], ['board', 10], [null, 14]];
  /* anything touched: back to the title. True when the touch only did that */
  function touch(hit = false) { idle = 0; if (!cab.show) { showT = 0; return false } if (hit) { stopShow(); return true } return false }
  function stopShow() { if (!cab.show) return; cab.show = null; showT = 0; turn = 0; call('attract', null) }
  cab.stopShow = stopShow;
  function stepShow(dt) { if (!cab.idle || seq) return;
    if (cab.show) { if ((showT -= dt) > 0) return } else { if (opt.state() !== 'title' || call('busy')) { idle = 0; showT = 0; turn = 0; return } idle += dt; if (showT > 0) { if ((showT -= dt) > 0) return } else if (idle < cab.idle) return }
    for (let n = 0; n < REEL.length; n++) { const [k, s] = REEL[turn++ % REEL.length]; if (k && call('attract', k) === false) continue; if (!k) call('attract', null); cab.show = k; showT = s; return } showT = 10 }

  // ---------- every frame ----------
  cab.poll = dt => { const l = pads(); let ate = false; dt = Math.min(0.05, dt);
    for (const i of [0, 1]) if (cab.dev[i] !== null && !l.some(p => p.index === cab.dev[i])) { cab.dev[i] = null; call('lost', i) }
    /* guns take the first free place; a controller only becomes player 2 when it asks (Start) or when it was his before */
    for (const p of l) if (!cab.dev.includes(p.index)) { if (isGun(p)) { if (cab.dev[0] === null) claim(0, p); else if (cab.dev[1] === null) claim(1, p) } else if (cab.dev[1] === null && lastId[1] === p.id && opt.joined(1) && p.index !== (call('p1pad') ?? -1)) claim(1, p) }
    for (const p of l) { const was = prev.get(p.index) || [], now = p.buttons.map((b, i) => down(p, i)), hit = i => now[i] && !was[i], any = now.some((b, i) => b && !was[i]); prev.set(p.index, now);
      if (seq) { if (any) seqPad(p, now.findIndex((b, i) => b && !was[i])); continue }
      if (any && touch(true)) { ate = true; continue }
      const i = cab.dev.indexOf(p.index), gun = isGun(p); if (any || !gun && p.axes.some((a, k) => k < 4 && Math.abs(a) > 0.3)) touch();
      if (i < 0) { /* a controller nobody owns: Start joins player 2 when player 1 is busy with something else */ if (hit(9) && opt.state() === 'play' && !opt.joined(1) && p.index !== (call('p1pad') ?? -1) && (set.mode || l.length > 1)) { claim(1, p); cab.press(1); ate = true } continue }
      if (!gun) { if (i !== 1) continue; const [ax, ay] = stick(p.axes[0] || 0, p.axes[1] || 0), [bx, by] = stick(p.axes[2] || 0, p.axes[3] || 0), q = pos[1];
        if (ax || ay || bx || by) { q[0] = clamp(q[0] + (ax + bx) * dt * H() / W(), 0.002, 0.998); q[1] = clamp(q[1] + (ay + by) * dt, 0.002, 0.998) }
        call('aim', 1, q[0] * W(), q[1] * H(), false); if (hit(9)) { cab.press(1); ate = true } else if (hit(7)) { if (/^(play|cont)$/.test(opt.state())) shoot(1, false) } else if (hit(2) || hit(4)) call('reload', 1); continue }
      const c = cfgOf(p), own = usesStick(p, c); if (!own) { if (hit(c.r)) call('reload', i); else if (hit(c.s ?? 9)) { cab.press(i); ate = true } continue }
      const g = readGun(p.axes, c); pos[i][0] = g.u; pos[i][1] = g.v; call('aim', i, g.u * W(), g.v * H(), g.out);
      if (hit(c.t)) shoot(i, g.out); else if (hit(c.r)) call('reload', i); else if (hit(c.s ?? 9)) { cab.press(i); ate = true } }
    stepShow(dt); return ate };
  /* a trigger: off the screen reloads, in a fight it fires, in a menu it presses what it points at */
  function shoot(i, out) { const s = opt.state(); if (out) { call('reload', i); return } if (s === 'play' && opt.joined(i)) { opt.fire(i); return } if (s === 'play' || s === 'cont') { cab.press(i); return }
    const el = doc && doc.elementFromPoint(pos[i][0] * W(), pos[i][1] * H()), b = el && el.closest && el.closest('button,[role=button],.btn,[data-l]'); if (b && !b.disabled) b.click() }

  // ---------- keys and pointer: 5 and 6 are the coin slots, 1 and 2 the start buttons ----------
  const inField = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName || '');
  const eat = e => { e.preventDefault(); e.stopImmediatePropagation() };
  if (env.addEventListener) {
    env.addEventListener('keydown', e => { if (e.repeat || !e.isTrusted && !opt.test || inField(e)) return; if (seq) { if (e.key === 'Escape') { eat(e); endSeq() } else eat(e); return }
      const coin = e.key === '5' || e.key === '6'; if (coin) { eat(e); cab.coin(); return } if (touch(true)) { eat(e); return } if (e.key === '1' || e.key === '2') { eat(e); cab.press(+e.key - 1) } }, true);
    env.addEventListener('pointerdown', e => { if (!e.isTrusted && !opt.test) return; if (seq) { if (!(e.target.closest && e.target.closest('.cabB'))) { eat(e); seqMouse(e) } return } if (touch(true)) { swallow = env.performance.now() + 500; eat(e) } }, true);
    env.addEventListener('pointermove', e => { if (Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) <= 2) return; touch(); if (e.isTrusted || opt.test) for (const p of pads()) if (p.index === cab.dev[0] && isGun(p)) rest.set(p.index, cfgOf(p).ax.map(a => p.axes[a] || 0)) }, true);
    for (const k of ['click', 'pointerup']) env.addEventListener(k, e => { if (swallow > env.performance.now()) eat(e) }, true) }

  // ---------- the white frame some guns need round the picture ----------
  let bord = null; cab.border = on => { set.border = !!on; save(); if (!doc) return; css(); if (!bord) { bord = doc.createElement('div'); bord.id = 'cabBorder'; doc.body.append(bord) } bord.style.display = on ? 'block' : 'none' };

  // ---------- calibration and gun test ----------
  let ui = null; function css() { if (doc.getElementById('cabCss')) return; const s = doc.createElement('style'); s.id = 'cabCss'; s.textContent = '#cabBorder{position:fixed;inset:0;z-index:2147480000;pointer-events:none;border:2.2vh solid #fff;box-sizing:border-box}#cabSet{position:fixed;inset:0;z-index:2147470000;background:#0b1626;color:#f4f4f0;cursor:crosshair;font:600 2.4vh/1.35 var(--cab-body,system-ui,sans-serif);text-align:center;user-select:none}#cabSet h2{position:absolute;left:10%;right:10%;top:26%;margin:0;font:900 6vh/1 var(--cab-head,Impact,sans-serif)}#cabSet p{position:absolute;left:20%;right:20%;top:35%;margin:0}#cabSet .t{position:absolute;width:11vh;height:11vh;margin:-5.5vh 0 0 -5.5vh;border:.5vh solid #e8b923;border-radius:50%;box-sizing:border-box}#cabSet .t::before,#cabSet .t::after{content:"";position:absolute;background:#e8b923}#cabSet .t::before{left:50%;top:15%;bottom:15%;width:.3vh;margin-left:-.15vh}#cabSet .t::after{top:50%;left:15%;right:15%;height:.3vh;margin-top:-.15vh}#cabSet .m{position:absolute;width:2.4vh;height:2.4vh;margin:-1.2vh 0 0 -1.2vh;border-radius:50%;box-shadow:0 0 0 .3vh #0b1626}#cabSet ul{position:absolute;left:50%;top:56%;transform:translateX(-50%);margin:0;padding:0;list-style:none;text-align:left}#cabSet li{padding:.4vh 0;color:#a9b6c8}#cabSet li::before{content:"\\25CB";display:inline-block;width:3vh}#cabSet li.ok{color:#8dffa8}#cabSet li.ok::before{content:"\\25CF"}#cabSet .cabB{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);display:flex;gap:2vh}#cabSet button{font:800 2.8vh/1 var(--cab-head,Impact,sans-serif);color:#fff;background:#d7262e;border:0;padding:1.6vh 4vh;min-height:44px;cursor:pointer}#cabSet button+button{background:#1f3658}'; doc.head.append(s) }
  const COL = ['#ff4b4b', '#4ba3ff'];
  cab.calibrate = i => { if (seq || !doc) return; stopShow(); css(); seq = { i, step: 'who', shots: [], pad: null, cfg: null, tick: {}, bad: '' }; ui = doc.createElement('div'); ui.id = 'cabSet'; ui.innerHTML = '<h2></h2><p></p><ul></ul><div class="cabB"><button data-c="done">Done</button><button data-c="again">Start Over</button></div>'; doc.body.append(ui);
    ui.querySelector('.cabB').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) b.dataset.c === 'done' ? endSeq() : restart() }); paint() };
  function endSeq() { if (!seq) return; seq = null; ui.remove(); ui = null; call('calibrated') }
  function restart() { Object.assign(seq, { step: seq.pad === null ? 'who' : 0, shots: [], tick: {}, cfg: null }); ui.querySelectorAll('.m').forEach(m => m.remove()); paint() }
  function paint() { const s = seq, h = ui.querySelector('h2'), p = ui.querySelector('p'), l = ui.querySelector('ul'); ui.querySelectorAll('.t').forEach(t => t.remove()); l.innerHTML = '';
    const at = (x, y) => { const t = doc.createElement('div'); t.className = 't'; t.style.left = x * 100 + '%'; t.style.top = y * 100 + '%'; ui.append(t) };
    if (s.step === 'who') { h.textContent = 'Player ' + (s.i + 1) + ' Gun'; p.textContent = 'Point the gun at the screen and pull its trigger.' }
    else if (s.step === 'test') { h.textContent = 'Test Player ' + (s.i + 1); p.textContent = s.pad === null ? 'This gun works as a mouse, so its own software sets the aim. Shoot anywhere: each dot is a hit.' : 'Shoot anywhere: each dot is a hit.'; for (const [x, y] of [...CORNERS, [0.5, 0.5]]) at(x, y);
      for (const [k, t] of [['hit', 'Trigger'], ['out', 'Reload: shoot off the screen'], ['btn', 'Reload button (optional): press it']]) { const q = doc.createElement('li'); q.textContent = t; q.className = s.tick[k] ? 'ok' : ''; l.append(q) } }
    else { h.textContent = 'Shoot The Target'; p.textContent = (s.bad ? s.bad + ' ' : '') + 'Stand where you will play. Target ' + (s.step + 1) + ' of 5.'; at(...(s.step < 4 ? CORNERS[s.step] : [0.5, 0.5])) } }
  function mark(u, v) { const m = doc.createElement('div'); m.className = 'm'; m.style.left = u * 100 + '%'; m.style.top = v * 100 + '%'; m.style.background = COL[seq.i]; ui.append(m); const a = ui.querySelectorAll('.m'); if (a.length > 24) a[0].remove() }
  const tickOff = k => { if (!seq.tick[k]) { seq.tick[k] = true; paint() } };
  function seqPad(p, b) { const s = seq;
    if (s.step === 'who') { const o = cab.dev.indexOf(p.index); if (p.mapping === 'standard' && !GUNS.test(p.id)) { s.bad = ''; ui.querySelector('p').textContent = 'That is a controller. It needs no setup: press Start on it to join.'; return } if (o >= 0 && o !== s.i) cab.dev[o] = null; if (cab.dev[s.i] !== p.index) claim(s.i, p); s.pad = p.index; s.t = b; s.step = 0; paint(); return }
    if (p.index !== s.pad) return;
    if (s.step === 'test') { const g = readGun(p.axes, s.cfg); if (b === s.cfg.t) { if (g.out) tickOff('out'); else { const el = doc.elementFromPoint(g.u * W(), g.v * H()), q = el && el.closest && el.closest('.cabB button'); if (q) { q.click(); return } mark(g.u, g.v); tickOff('hit') } } else if (b !== (s.cfg.s ?? 9)) { s.cfg.r = b; save(); tickOff('btn') } return }
    if (b !== s.t) return; s.shots.push([...p.axes]); s.bad = '';
    if (s.step < 3) { s.step++; paint(); return }
    if (s.step === 3) { const ax = findAxes(s.shots), H3 = ax && solveQuad(s.shots.map(q => [q[ax[0]], q[ax[1]]]), CORNERS); if (!H3) { s.shots = []; s.step = 0; s.bad = 'The gun is not sending where it points. Set it to joystick mode in its own software.'; paint(); return } s.cfg = { ax, h: H3, t: s.t, r: s.t === 1 ? 0 : 1 }; s.step = 4; paint(); return }
    { const g = readGun(p.axes, s.cfg), off = Math.hypot((g.u - 0.5) * W(), (g.v - 0.5) * H()) / H(); if (off > 0.07) { s.shots = []; s.step = 0; s.cfg = null; s.bad = 'The middle did not line up, so let\u2019s go again.'; paint(); return } set.guns[gid(p)] = s.cfg; save(); s.step = 'test'; mark(g.u, g.v); paint() } }
  function seqMouse(e) { const s = seq; if (s.step === 'who') { s.step = 'test'; paint(); return } if (s.step !== 'test' || s.pad !== null) return; const x = e.clientX, y = e.clientY; if (x <= 1 || y <= 1 || x >= W() - 2 || y >= H() - 2) { tickOff('out'); return } if (e.button) { tickOff('btn'); return } mark(x / W(), y / H()); tickOff('hit') }
  cab.calibrating = () => !!seq; cab.isGun = isGun; cab.save = save; if (set.border && doc && doc.body) cab.border(true);
  return cab }
