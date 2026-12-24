// The ten best runs on this machine, with three initials (0.13.0). Letters go in by shooting or clicking them, with a controller, or by typing.
// The run is saved at once under the last initials used, so closing the sheet never loses it; Done only changes the name on it.
const KEY = 'sb_top', $ = i => document.getElementById(i), MODE = { e: 'Easy', n: 'Normal', h: 'Hard' }; let cur = null, name = '', fresh = true, after = null;
const clean = l => (Array.isArray(l) ? l : []).filter(o => o && o.s > 0 && isFinite(o.s)).map(o => ({ n: String(o.n || '').replace(/[^A-Z]/g, '').slice(0, 3) || 'AAA', s: Math.floor(o.s), m: MODE[o.m] ? o.m : 'n', e: Math.max(1, Math.min(9, o.e | 0)), id: +o.id || 0 })).sort((a, b) => b.s - a.s).slice(0, 10);
const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) || '[]')) } catch (e) { return [] } }, write = l => { try { localStorage.setItem(KEY, JSON.stringify(l)) } catch (e) {} };
/* s score, m mode (e, n, h), e the last episode reached. True when it makes the board, and the initials sheet opens */
export function enterRun(s, m, e) { let l = read(); if (!(s > 0) || (l.length === 10 && s <= l[9].s)) return false; let last = 'AAA'; try { last = localStorage.getItem('sb_ini') || last } catch (x) {} name = clean([{ n: last, s: 1 }])[0].n; fresh = true; cur = Date.now(); l = clean([...l, { n: name, s, m, e, id: cur }]); write(l);
  $('iniP').textContent = 'Place ' + (l.findIndex(o => o.id === cur) + 1) + ' \u00b7 ' + s.toLocaleString(); show(); $('ini').classList.add('on'); return true }
function show() { for (let i = 0; i < 3; i++) $('iniL').children[i].textContent = name[i] || '\u2013' }
/* the first letter replaces the name that was there */
function letter(c) { if (fresh) name = ''; fresh = false; if (name.length < 3) name += c; show() }
function del() { fresh = false; name = name.slice(0, -1); show() }
function done() { if (name) { const l = read(), o = l.find(o => o.id === cur); if (o) o.n = name; write(l); try { localStorage.setItem('sb_ini', name) } catch (e) {} } $('ini').classList.remove('on'); drawTop(cur); $('top').classList.add('on'); after && after() }
export function drawTop(hl = 0) { const l = read(); $('topB').innerHTML = l.length ? l.map((o, i) => `<div class="hs${o.id && o.id === hl ? ' me' : ''}"><i>${i + 1}</i><b>${o.n}</b><span>${MODE[o.m]} \u00b7 Episode ${o.e}</span><em>${o.s.toLocaleString()}</em></div>`).join('') : '<p class="none">No runs yet. Finish one to set the first score.</p>' }
export function setupBoard(onDone) { after = onDone; $('iniG').innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => `<button data-l="${c}">${c}</button>`).join('') + '<button data-l="del" class="w">Delete</button><button data-l="ok" class="w go" data-first>Done</button>';
  $('iniG').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const c = b.dataset.l; c === 'del' ? del() : c === 'ok' ? done() : letter(c) });
  addEventListener('keydown', e => { if (!$('ini').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[a-z]$/i.test(e.key)) letter(e.key.toUpperCase()); else if (e.key === 'Backspace') del(); else if (e.key === 'Enter' && e.isTrusted && !(document.activeElement && document.activeElement.dataset.l)) done(); else return; e.preventDefault(); e.stopPropagation() }, true) }
