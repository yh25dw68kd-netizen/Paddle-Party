// Musik in Echtzeit: Lieder (lieder.js) werden Takt für Takt arrangiert. Fünf Spuren (Schlagzeug, Bass, Akkorde, Melodie, Druck) laufen synchron
// und werden nach Zustand und Intensität gemischt. Form, Soloinstrument, Tonart und Verzierungen wechseln je Seed.
import { makeRng, clamp, lerp, smooth } from './util.js';
/** Melodie-Text → [[Schritt ab Teilanfang, Halbton, Länge]…] */
export function lies(txt) { const r = []; let t = 0; for (const w of txt.split(/\s+/)) { if (!w || w === '|') continue; const [n, l] = w.split('.'); if (n !== '-') r.push([t, +n, +l]); t += +l; } r.laenge = t; return r; }
/** Akkord-Text → je Takt [[Start, Grundton, Art, Länge]…] */
export function akkorde(txt) { return txt.split(' ').map((w) => { const p = w.split('/'); return p.map((q, i) => { const m = /^(\d+)(m|p)?$/.exec(q); return [i * 8, +m[1], m[2] === 'm' ? 'moll' : m[2] === 'p' ? 'pow' : 'dur', 16 / p.length]; }); }); }

// Pegel je Instrument (aus Messung), Panorama, Hall
const I = { git: [1.6, -0.2, 0.22], solo: [1.45, 0.12, 0.25], trem: [1.25, 0.1, 0.35], blas: [1.15, 0.15, 0.25], akk: [1.35, -0.1, 0.18], pfiff: [1.1, 0.1, 0.4], mari: [1.7, 0.2, 0.25], glock: [1.45, 0.12, 0.45], zupf: [1.0, 0.25, 0.3], saeg: [1.1, 0, 0.3], orgel: [0.55, 0, 0.2], bass: [0.75, 0, 0], tuba: [0.82, 0, 0.06], hack: [1.3, 0.32, 0.12], riff: [0.85, -0.35, 0.08], tschk: [0.7, 0.32, 0.05],
  bd: [0.72, 0, 0.02], bde: [0.66, 0, 0], sn: [1.0, 0, 0.12], sng: [0.8, 0.05, 0.08], clap: [0.85, 0, 0.18], rim: [0.9, 0.1, 0.15], hh: [1.0, 0.25, 0.02], ho: [1.0, 0.25, 0.04], ride: [1.4, -0.25, 0.08], crash: [0.95, -0.2, 0.15], tomh: [0.75, -0.3, 0.1], tomm: [0.75, 0, 0.1], tomt: [0.8, 0.3, 0.1], tapan: [0.8, 0, 0.12], tamb: [1.2, -0.3, 0.08], shak: [1.7, 0.35, 0.05], cow: [0.6, -0.2, 0.1], kgl: [0.8, 0.4, 0.3], holz: [0.7, 0.3, 0.15], hey: [1.1, 0, 0.25], steig: [0.6, 0, 0.15] };
const SPUR = ['trommel', 'perk', 'bass', 'akkord', 'melodie', 'druck'];
// Schlagmuster: X betont, x normal, g leise
const TAKTE = {
  funk: { bd: ['X.....x.X.....x.', 'X..x..x...X..x..'], sn: ['....X.......X...', '....X..g.g..X..g'], hh: ['x.x.x.x.x.x.x.x.', 'XgxgXgxgXgxgXgxg'], ho: ['..............x.', '..............x.'], perk: [['shak', 'gxXxgxXxgxXxgxXx'], ['tamb', '....x.......x...'], ['cow', 'x..x..x.........']] },
  ska: { bd: ['X.......X.......', 'X.......X.....x.'], sn: ['....X.......X...', '....X.......X..g'], hh: ['..x...x...x...x.', '..X.g.X.g.X.g.X.'], ho: ['................', '......x.......x.'], perk: [['tamb', '..x...x...x...x.'], ['kgl', 'x.......x.......'], ['holz', 'x.x.x...x.x.x...']] },
  boogie: { bd: ['X...x...X...x...', 'X...x..xX...x.x.'], sn: ['..g.X.g...g.X.gg', 'g.g.X.ggg.g.X.gx'], hh: ['x...x...x...x...', 'X.x.X.x.X.x.X.x.'], ho: ['................', '..............x.'], perk: [['tamb', '....X.......X...'], ['shak', 'x.X.x.X.x.X.x.X.'], ['cow', 'x...x...x...x...']] },
  surf: { bd: ['X.......X.x.....', 'X.....x.X.x...x.'], sn: ['....X.x.....X...', '....X.x...g.X.gg'], hh: ['x.x.x.x.x.x.x.x.', 'X.x.X.x.X.x.X.x.'], ho: ['................', '..............x.'], perk: [['tamb', '....X.......X...'], ['shak', 'gxXxgxXxgxXxgxXx'], ['ride', 'X.x.X.x.X.x.X.x.']] },
  haus: { bd: ['X...X...X...X...', 'X...X...X...X..x'], clap: ['....X.......X...', '....X.......X...'], sn: ['................', '....x.......x.gg'], hh: ['..g...g...g...g.', 'g.xgg.xgg.xgg.xg'], ho: ['..x...x...x...x.', '..X...X...X...X.'], perk: [['shak', 'xgXgxgXgxgXgxgXg'], ['tamb', '..x...x...x...x.'], ['holz', 'x..x..x...x..x..']] },
};
// Wirbel am Ende eines Teils (ersetzt die letzten 8 Schritte)
const WIRBEL = [[['sn', 8], ['sn', 10], ['tomh', 11], ['tomm', 12], ['tomm', 13], ['tomt', 14], ['tomt', 15]], [['sng', 8], ['sng', 9], ['sn', 10], ['sng', 11], ['sn', 12], ['sn', 13], ['sn', 14], ['sn', 15]], [['tomh', 8], ['tomh', 9], ['sn', 10], ['tomm', 12], ['tomm', 13], ['sn', 14]], [['sn', 8], ['sn', 11], ['sn', 14], ['tomt', 9], ['tomt', 12], ['tomt', 15]], [['clap', 8], ['clap', 12], ['clap', 14], ['tomt', 10], ['tomt', 15]]];

export function createMusik({ ctx, out, BANK, hall, LIEDER, takte }) {
  if (takte) Object.assign(TAKTE, takte);
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  // Summe: Kompressor klebt, dann Klang; eigener kleiner Hall
  const komp = ctx.createDynamicsCompressor(); komp.threshold.value = -20; komp.knee.value = 10; komp.ratio.value = 2.6; komp.attack.value = 0.012; komp.release.value = 0.16;
  const mitte = ctx.createBiquadFilter(); mitte.type = 'peaking'; mitte.frequency.value = 420; mitte.Q.value = 0.7; mitte.gain.value = -1.5; const luft = ctx.createBiquadFilter(); luft.type = 'highshelf'; luft.frequency.value = 5200; luft.gain.value = 2; const summe = gain(0.9, komp); komp.connect(mitte); mitte.connect(luft); luft.connect(out);
  const raum = ctx.createConvolver(); raum.normalize = false; raum.buffer = hall(1.6, 0.34, 5200, 0.012, [[0.021, 0.5], [0.037, 0.4], [0.061, 0.3]]); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; hp.connect(raum); raum.connect(gain(0.5, summe));
  const vib = ctx.createOscillator(), vibG = gain(9); vib.frequency.value = 5.3; vib.connect(vibG); vib.start();
  const hatPan = !!ctx.createStereoPanner;
  // Instrumente nach Tonhöhe
  const TON = {}; let fertig = false;
  function bereit() { if (fertig) return; let n = 0; for (const [id, v] of BANK) { const m = /^([a-z]+)#(\d+)$/.exec(id); if (m) { (TON[m[1]] ||= []).push([+m[2], v]); n++; } } for (const k in TON) TON[k].sort((a, b) => a[0] - b[0]); fertig = n > 0; }

  // ---- Lauf = eine zusammenhängende Wiedergabe mit eigenen Spurreglern; beim harten Wechsel wird der alte ausgeblendet
  let lauf = null; const W = { zustand: 'aus', int: 0, karte: 'spiel', seed: 1 };
  function neuerLauf(lied, art, wann, einblenden = 0.01) {
    const aus = gain(einblenden > 0.05 ? 0 : 1, summe); if (einblenden > 0.05) aus.gain.setTargetAtTime(1, wann, einblenden / 3);
    const L = { lied, art, S: LIEDER[lied], aus, sp: {}, inst: {}, t: wann, takt: 0, teil: null, tt: 0, form: [], rng: makeRng((W.seed | 0) * 31 + (art === 'lobby' ? 5 : 11)), hub: 0, eil: 1, zaehl: { A: 0, B: 0, C: 0, D: 0 }, halt: false, dreh: 0 };
    L.ton = L.S.ton + L.rng.pick([0, 0, -1, 1, 2]); L.solo = L.rng.int(0, 5); for (const k of SPUR) L.sp[k] = gain(0, aus); mische(L, true); return L;
  }
  function beende(L, tau = 0.05) { if (!L) return; const t = ctx.currentTime; L.halt = true; L.aus.gain.cancelScheduledValues(t); L.aus.gain.setTargetAtTime(0, t, tau); setTimeout(() => { try { L.aus.disconnect(); } catch { /* egal */ } }, 5000 + tau * 5000); }
  // Zielpegel der Spuren nach Zustand und Intensität
  function mische(L, sofort) {
    const x = L.art === 'letzte10' ? 1 : W.int, z = L.art; let p;
    if (z === 'lobby') p = { trommel: 0.7, perk: 0.55, bass: 0.72, akkord: 0.85, melodie: 0.8, druck: 0 };
    else if (z === 'intro') p = { trommel: 0.8, perk: 0.7, bass: 0.8, akkord: 0.8, melodie: 0, druck: 0.4 };
    else if (z === 'sieg') p = { trommel: 0.9, perk: 0.7, bass: 0.85, akkord: 0.85, melodie: 1, druck: 0.7 };
    else p = { trommel: lerp(0.78, 1, x), perk: smooth(0.15, 0.7, x) * 0.95, bass: lerp(0.8, 0.95, x), akkord: lerp(0.75, 0.9, x), melodie: lerp(0.8, 0.95, x), druck: smooth(0.4, 0.85, x) };
    const t = ctx.currentTime; for (const k of SPUR) { if (sofort) L.sp[k].gain.value = p[k]; else if (Math.abs((L.zp?.[k] ?? -1) - p[k]) > 0.01) L.sp[k].gain.setTargetAtTime(p[k], t, 0.5); } L.zp = p;
  }
  // ---- Einzelton
  function ausgang(L, spur, name) { const k = spur + name; let e = L.inst[k]; if (!e) { const q = I[name] || [0.6, 0, 0.1]; e = gain(q[0]); let n = e; if (hatPan && q[1]) { const p = ctx.createStereoPanner(); p.pan.value = q[1]; e.connect(p); n = p; } n.connect(L.sp[spur]); if (q[2] > 0.01) { const s = gain(q[2] * 1.4); L.sp[spur].hallG ||= gain(1); n.connect(s); const h = (L.hall ||= {}); h[spur] ||= (() => { const g = gain(1, hp); return g; })(); s.connect(h[spur]); } L.inst[k] = e; } return e; }
  let zahl = 0;
  function ton(L, spur, name, midi, t, d, v, o) {
    if (api.nur && !api.nur.includes(spur)) return; let e = null, rate = 1; const probe = o?.probe || (name === 'trem' ? 'git' : name);
    if (midi == null) { const b = BANK.get(probe); if (!b) return; e = b[(Math.random() * b.length) | 0]; rate = 1 + (Math.random() - 0.5) * 0.02; }
    else { const T = TON[probe]; if (!T) return; let b = T[0]; for (const q of T) if (Math.abs(q[0] - midi) < Math.abs(b[0] - midi)) b = q; e = b[1][(Math.random() * b[1].length) | 0]; rate = 2 ** ((midi - b[0]) / 12); }
    api.mit?.(spur, name, midi, t, d); if (zahl > 230) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = e.b; s.playbackRate.value = rate; const jetzt = ctx.currentTime; if (t < jetzt) t = jetzt;
    if (o?.gleit) { s.playbackRate.setValueAtTime(rate * 2 ** (-o.gleit / 12), t); s.playbackRate.exponentialRampToValueAtTime(rate, t + 0.085); } if (o?.vib && s.detune) vibG.connect(s.detune);
    const len = e.d / rate; g.gain.setValueAtTime(v, t); let ende = len; if (d != null && d < len) { g.gain.setTargetAtTime(0, t + Math.max(0.03, d), o?.aus ?? 0.035); ende = Math.min(len, d + (o?.aus ?? 0.035) * 6); }
    s.connect(g); g.connect(ausgang(L, spur, name)); s.start(t, e.a, e.d); s.stop(t + ende + 0.01); zahl++; s.onended = () => { zahl--; try { if (o?.vib && s.detune) vibG.disconnect(s.detune); g.disconnect(); } catch { /* egal */ } };
  }
  const stufe = (r, art) => (art === 'moll' ? [r, r + 3, r + 7] : art === 'pow' ? [r, r + 7, r + 12] : [r, r + 4, r + 7]);
  /** Akkordtöne möglichst nah um eine Mitte */
  function lage(L, r, art, mitteM, n = 3) { const a = []; for (const p of stufe(r, art)) { let m = L.ton + L.hub + p; while (m > mitteM + 6) m -= 12; while (m <= mitteM - 6) m += 12; a.push(m); } if (n === 4) a.push(Math.min(...a) + 12); return a.sort((x, y) => x - y); }
  const tief = (L, r, lo) => { let m = L.ton + L.hub + r; while (m >= lo + 12) m -= 12; while (m < lo) m += 12; return m; };

  // ---- Form: Reihenfolge der Teile, je Seed anders
  function form(L) {
    if (L.art === 'lobby') return L.rng.pick([['V4', 'A', 'B', 'A', 'D', 'C'], ['V4', 'A', 'D', 'C', 'A', 'B'], ['V4', 'D', 'A', 'C', 'D', 'B']]);
    if (L.art === 'letzte10') return ['C', 'C']; if (L.art === 'intro') return ['V4', 'V4'];
    if (L.art === 'sieg') return ['C', 'A', 'B', 'C']; const erste = !L.schon; L.schon = true;
    const f = L.rng.pick([['A', 'B', 'C', 'D', 'A', 'C'], ['A', 'A', 'B', 'D', 'C', 'B'], ['A', 'C', 'B', 'A', 'D', 'C'], ['A', 'B', 'A', 'C', 'D', 'B']]); return erste ? ['V2', ...f] : f;
  }
  function naechsterTeil(L) {
    if (!L.form.length) L.form = form(L).slice(); const k = L.form.shift();
    if (k[0] === 'V') { L.teil = { k: 'V', n: +k[1], ak: akkorde(L.S.A.ak), mel: [], solo: null }; } else { const s = L.S[k], c = L.zaehl[k]++; L.teil = { k, n: 8, ak: akkorde(s.ak), mel: lies(s.mel), solo: L.S.soli[k][(c + (L.rng.chance(0.3) ? 1 : 0)) % L.S.soli[k].length], c }; }
    L.tt = 0; L.wirbel = L.rng.pick(WIRBEL); L.dreh = L.rng.int(0, 2); L.dichte = L.rng.range(0, 1);
  }
  // ---- ein Takt
  function schreibeTakt(L) {
    if (!L.teil || L.tt >= L.teil.n) naechsterTeil(L); const T = L.teil, S = L.S, bpm = S.bpm * L.eil, sech = 15 / bpm, sw = S.swing, t0 = L.t, bar = L.tt, letzter = bar === T.n - 1, leise = L.art === 'lobby';
    const zeit = (s) => t0 + (s + (s & 1 ? sw : 0)) * sech, hoch = L.art !== 'lobby' && (W.int > 0.55 || L.art === 'letzte10' || L.art === 'sieg'), G = TAKTE[S.groove], A = T.ak[bar % T.ak.length], akk = (s) => (A[1] && s >= 8 ? A[1] : A[0]);
    // Schlagzeug
    const wirbel = letzter && !leise && T.k !== 'V'; const spiele = (name, m, spur, f = 1) => { if (!m) return; for (let s = 0; s < 16; s++) { const c = m[s]; if (c === '.' || (wirbel && spur === 'trommel' && s >= 8 && name !== 'bd' && name !== 'bde')) continue; const v = (c === 'X' ? 1 : c === 'x' ? 0.72 : 0.42) * f * (0.92 + Math.random() * 0.12); ton(L, spur, name, null, zeit(s), null, v); } };
    const mu = hoch ? 1 : 0, trocken = T.k === 'V' && L.art === 'intro';
    if (trocken) { for (let s = 0; s < 16; s += 2) ton(L, 'trommel', s % 4 ? 'tomm' : 'tomt', null, zeit(s), null, 0.35 + 0.05 * (bar * 2 + s / 4)); if (letzter) for (let s = 8; s < 16; s++) ton(L, 'trommel', 'sn', null, zeit(s), null, 0.3 + (s - 8) * 0.07); }
    else {
      spiele(S.groove === 'haus' ? 'bde' : 'bd', G.bd[mu], 'trommel', leise ? 0.8 : 1); spiele(leise ? 'rim' : 'sn', G.sn[leise ? 0 : mu].replace(/g/g, '.'), 'trommel'); if (!leise) for (let s = 0; s < 16; s++) if (G.sn[mu][s] === 'g' && !(wirbel && s >= 8)) ton(L, 'trommel', 'sng', null, zeit(s), null, 0.7 + Math.random() * 0.3);
      if (G.clap) spiele('clap', G.clap[mu], 'trommel'); spiele('hh', G.hh[leise ? 0 : mu], 'trommel', leise ? 0.6 : 0.9); if (!leise) spiele('ho', G.ho[mu], 'trommel', 0.9);
      const P = G.perk; spiele(P[0][0], P[0][1], 'perk'); if (T.k !== 'A' || T.c % 2) spiele(P[1][0], P[1][1], 'perk'); if ((T.k === 'D' || T.k === 'C') && !leise) spiele(P[2][0], P[2][1], 'perk', 0.8);
      if (wirbel) for (const [n, s] of L.wirbel) ton(L, 'trommel', n, null, zeit(s), null, 0.62 + (s - 8) * 0.045);
      if (bar === 0 && !leise) ton(L, 'trommel', 'crash', null, t0, null, T.k === 'V' ? 0.7 : 0.9); if (bar === 4 && hoch) ton(L, 'trommel', 'crash', null, t0, null, 0.5);
      if (T.k === 'D' && !leise) for (const s of [0, 6, 8, 14]) ton(L, 'druck', 'tapan', null, zeit(s), null, 0.8);
      if (!leise && hoch && (T.k === 'D' ? bar % 2 === 1 : T.k === 'C' && bar % 4 === 3)) { ton(L, 'druck', 'hey', null, zeit(T.k === 'D' ? 12 : 8), null, 0.9); if (T.k === 'D') ton(L, 'druck', 'hey', null, zeit(14), null, 0.7); }
      if (letzter && !leise && hoch) ton(L, 'druck', 'steig', null, t0 + 16 * sech - 1.98 > t0 - 0.4 ? Math.max(t0, t0 + 16 * sech - 1.98) : t0, null, 0.5);
    }
    // Bass
    const B = (s, m, l, v = 0.9) => ton(L, 'bass', S.groove === 'ska' && T.k !== 'C' ? 'tuba' : 'bass', m, zeit(s), l * sech * 0.92, v * (0.95 + Math.random() * 0.08)), nb = akkordNach(T, bar);
    { const wr = (s) => tief(L, akk(s)[1], 31), W5 = (s) => { const m = wr(s) + 7; return m > 45 ? m - 12 : m; }, r = wr(0), ziel = nb != null ? tief(L, nb, 31) : r;
      if (trocken) { for (let s = 0; s < 16; s += 2) B(s, r, 1.6, 0.7); }
      else if (S.groove === 'ska') { B(0, r, 3); if (hoch) B(4, r, 2, 0.6); B(8, A[1] ? wr(8) : W5(8), 3); if (letzter || bar % 2) { const d = ziel > wr(8) ? -2 : 2; B(12, ziel + d * 2 > 28 ? ziel + d : ziel, 2, 0.75); } else B(12, wr(12), 2, 0.7); }
      else if (S.groove === 'boogie') { const q = [0, 0, 7, 7, 9, 9, 10, 9], q2 = [0, 0, 4, 4, 7, 7, 9, 7]; for (let i = 0; i < 8; i++) { const a = akk(i * 2), n = a[2] === 'moll' ? [0, 0, 7, 7, 10, 10, 7, 7][i] : (bar % 2 ? q2 : q)[A[1] ? i % 4 : i]; B(i * 2, wr(i * 2) + n, 1.7, i % 2 ? 0.72 : 0.92); } }
      else if (S.groove === 'surf') { const q = bar % 4 === 3 ? [0, 0, 7, 7, 12, 12, 7, 7] : [0, 0, 0, 0, 7, 7, 0, 0]; for (let i = 0; i < 8; i++) B(i * 2, wr(i * 2) + q[i], 1.7, i % 2 ? 0.74 : 0.92); }
      else if (S.groove === 'haus') { for (const s of hoch ? [2, 3, 6, 7, 10, 11, 14, 15] : [2, 6, 10, 14]) B(s, wr(s) + (s & 1 ? 12 : 0), s & 1 ? 0.9 : hoch ? 1 : 1.8, s & 1 ? 0.6 : 0.92); B(0, wr(0), 1.2, 0.7); }
      else { B(0, r, 2.6); B(3, r, 1, 0.6); B(6, r + 7 > 45 ? r - 5 : r + 7, 1.6, 0.75); B(8, wr(8), 2, 0.8); B(11, wr(8), 1, 0.55); if (ziel !== r) B(14, ziel + (ziel > r ? -2 : 2), 1.6, 0.7); else B(14, r + 12, 1.2, 0.6); } }
    // Akkorde
    const hack = (s, v = 0.8) => { const a = akk(s), m = tief(L, a[1], 40); ton(L, 'akkord', 'hack', m, zeit(s), null, v * (0.9 + Math.random() * 0.15), { probe: a[2] === 'moll' ? 'hackmoll' : 'hackdur' }); };
    const riff = (s, l, v = 0.8, spur = 'akkord') => { const a = akk(s), m = tief(L, a[1], 40); ton(L, spur, 'riff', m, zeit(s), l * sech * 0.9, v, { probe: 'riff' + a[2], aus: 0.03 }); };
    const flaeche = (name, mt, v, spur = 'akkord') => { for (const a of A) for (const m of lage(L, a[1], a[2], mt)) ton(L, spur, name, m, zeit(a[0]), a[3] * sech * 0.97, v, { aus: 0.05 }); };
    if (trocken) { for (const s of [0, 3, 6, 8, 11, 14]) riff(s, 1.6, 0.6); }
    else if (S.groove === 'ska') { for (const s of [2, 6, 10, 14]) hack(s); if (hoch) for (const s of [3, 11]) ton(L, 'akkord', 'tschk', null, zeit(s), null, 0.7); if (T.solo !== 'akk') for (const s of [2, 6, 10, 14]) for (const m of lage(L, akk(s)[1], akk(s)[2], 64)) ton(L, 'akkord', 'akk', m, zeit(s), sech * 1.3, 0.34); if (T.k === 'C' || T.k === 'D') riff(0, 7, 0.65, 'druck'), riff(8, 7, 0.65, 'druck'); }
    else if (S.groove === 'boogie') { if (T.k === 'B') { riff(0, A[1] ? 7 : 15, 0.75); if (A[1]) riff(8, 7, 0.75); for (const s of [4, 12]) hack(s, 0.7); } else { for (const s of bar % 2 ? [0, 3, 6, 10, 12] : [0, 3, 6, 11]) riff(s, s === 6 ? 3.5 : 1.8, s ? 0.66 : 0.8); for (const s of [4, 12]) ton(L, 'akkord', 'tschk', null, zeit(s), null, 0.8); } if (T.k === 'C') flaeche('orgel', 64, 0.5); }
    else if (S.groove === 'surf') { for (const s of [2, 6, 10, 14]) hack(s, 0.7); if (hoch || T.k === 'C') { riff(0, 7.5, 0.62); riff(8, 7.5, 0.55); } if (T.k !== 'A') flaeche('orgel', 65, 0.55); }
    else if (S.groove === 'haus') { const a4 = (s) => lage(L, akk(s)[1], akk(s)[2], 66, 4), mu2 = [[0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 3, 2], [0, 2, 1, 3, 0, 2, 1, 3, 0, 2, 1, 3, 2, 3, 1, 2], [0, 3, 2, 3, 1, 3, 2, 3, 0, 3, 2, 3, 1, 3, 2, 1]][L.dreh]; if (T.solo !== 'zupf') for (let s = 0; s < 16; s++) if (hoch || s % 2 === 0 || s % 8 === 3) ton(L, 'akkord', 'zupf', a4(s)[mu2[s]], zeit(s), sech * 1.4, (s % 4 ? 0.5 : 0.68)); flaeche('orgel', 62, 0.8); if (hoch) for (const s of [2, 6, 10, 14]) hack(s, 0.42); }
    else { const p = [[0, 3, 6, 10, 13], [2, 6, 7, 10, 14], [0, 6, 8, 11, 14]][L.dreh]; for (const s of p) hack(s, s % 4 ? 0.6 : 0.75); for (const s of [4, 12]) ton(L, 'akkord', 'tschk', null, zeit(s), null, 0.6); if (T.k !== 'A') flaeche('orgel', 62, 0.55); }
    // Pumpen im Viererbeat
    if (S.groove === 'haus' && !trocken) for (let s = 0; s < 16; s += 4) { const g = (L.inst['akkordorgel'] || {}).gain; if (g) { const p = I.orgel[0], z = zeit(s); g.setTargetAtTime(p * 0.4, z, 0.01); g.setTargetAtTime(p, z + 0.07, 0.09); } }
    // Melodie: Soloinstrument, bei Wiederholung verziert
    if (T.solo) {
      const nb2 = T.solo, okt = nb2 === 'pfiff' ? 12 : nb2 === 'glock' ? (S.ton >= 57 ? 0 : 12) : nb2 === 'mari' ? 0 : 0; let bs = L.ton + L.hub + okt; if ((nb2 === 'saeg' || nb2 === 'blas') && bs > 58) bs -= 12; if (T.k === 'C' && S.ton >= 60 && nb2 !== 'glock') bs = L.ton + L.hub - 12; if (nb2 === 'pfiff') while (bs + 12 > 78) bs -= 12;
      for (let i = 0; i < T.mel.length; i++) {
        const [at, n, l] = T.mel[i]; if (at < bar * 16 || at >= bar * 16 + 16) continue; const s = at - bar * 16, z = zeit(s) + (Math.random() - 0.5) * 0.008, d = l * sech, m = bs + n, v = (s % 4 === 0 ? 0.95 : 0.82) * (0.95 + Math.random() * 0.08);
        if (nb2 === 'trem') { if (l >= 2) for (let k = 0; k < l; k++) ton(L, 'melodie', 'trem', m, zeit(s + k), sech * 1.05, v * (k % 2 ? 0.66 : 0.9)); else ton(L, 'melodie', 'trem', m, z, d, v); }
        else if (nb2 === 'solo') { const vor = T.mel[i - 1], g = vor && at - vor[0] <= 4 ? clamp(n - vor[1], -3, 3) : 2; ton(L, 'melodie', 'solo', m, z, d * 0.97, v, { gleit: l >= 3 ? g || 1 : l === 2 && L.dreh === 1 ? g * 0.5 : 0, vib: l >= 5, aus: 0.05 }); }
        else if (nb2 === 'git' || nb2 === 'mari' || nb2 === 'glock' || nb2 === 'zupf') { ton(L, 'melodie', nb2, m, z, nb2 === 'git' ? d + 0.12 : null, v, { aus: 0.08 }); if (nb2 === 'mari' && l >= 6) for (let k = 2; k < l; k += 2) ton(L, 'melodie', 'mari', m, zeit(s + k), null, v * 0.4); if (nb2 === 'zupf') ton(L, 'melodie', 'glock', m + 12 > 90 ? m : m + 12, z, null, v * 0.4); }
        else { ton(L, 'melodie', nb2, m, z, d * (l <= 2 ? 0.82 : 0.94), v, { aus: 0.04 }); if (nb2 === 'akk' && T.c > 0 && l >= 2) { const a = akk(s), t2 = terz(L, a, m); if (t2) ton(L, 'melodie', 'akk', t2, z, d * 0.9, v * 0.5); } if (nb2 === 'blas') { const a = akk(s), t2 = terz(L, a, m); if (t2) ton(L, 'melodie', 'blas', t2, z + 0.004, d * 0.88, v * 0.55); } if (nb2 === 'saeg') ton(L, 'melodie', 'glock', m + 12, z, null, v * 0.35); }
      }
    }
    // Druck: Bläserstiche in Melodiepausen, tiefe Gitarre
    if (!leise && !trocken) {
      const st = (s, l, v = 0.55) => { const a = akk(s); for (const m of lage(L, a[1], a[2], 65)) ton(L, 'druck', 'blas', m, zeit(s), l * sech * 0.85, v, { aus: 0.03 }); };
      if (T.solo !== 'blas' && !L.S.elektro) { if (T.k === 'A') { if (bar % 2) { st(10, 1.4); st(12, 1.4); st(14, 2, 0.62); } } else if (T.k === 'B') { if (bar % 2 === 0) { st(0, 2, 0.6); st(3, 2, 0.5); } } else if (T.k === 'D' || T.k === 'V') { st(0, 2, 0.6); st(6, 2, 0.5); } }
      if (L.S.elektro && T.k !== 'A') for (const s of [0, 3, 6, 8, 11, 14]) for (const m of lage(L, akk(s)[1], akk(s)[2], 66)) ton(L, 'druck', 'saeg', m, zeit(s), sech * 1.2, 0.26, { aus: 0.03 });
      if (!L.S.elektro && !L.S.leicht && hoch) for (let s = 0; s < 16; s++) if (s % 2 || s % 8 === 0) ton(L, 'druck', 'git', tief(L, akk(s)[1], 40), zeit(s), sech * 0.55, s % 4 ? 0.3 : 0.45, { aus: 0.02 });
    }
    L.t += 16 * sech; L.tt++; L.takt++;
  }
  const akkordNach = (T, bar) => { const a = T.ak[(bar + 1) % T.ak.length]; return a?.[0]?.[1]; };
  /** zweite Stimme: nächster Akkordton 3–9 Halbtöne darunter */
  function terz(L, a, m) { let best = 0; for (const p of stufe(a[1], a[2])) for (let o = -36; o <= 48; o += 12) { const q = L.ton + L.hub + p + o; if (q <= m - 3 && q >= m - 9 && q > best) best = q; } return best; }
  // ---- Fanfare / Trostlied
  function fanfare(t, hub) { const L = neuerLauf(W.karte in LIEDER ? W.karte : 'spiel', 'sieg', t); L.hub = hub; const M = lies(L.S.C.mel).filter((q) => q[0] >= 110), sech = 15 / 132, b = (L.ton > 58 ? L.ton - 12 : L.ton) + hub; // letzte Takte des Themas als Auftakt
    for (const [at, n, l] of M) for (const [d, v] of [[0, 1], [-12, 0.7]]) ton(L, 'melodie', 'blas', b + n + d, t + (at - 110) * sech, l * sech * 0.9, v); let k = 0; for (const s of [0, 4, 6, 10, 12, 14, 16]) { ton(L, 'trommel', 'tomt', null, t + s * sech, null, 0.8); ton(L, 'trommel', 'sn', null, t + s * sech, null, 0.5 + 0.05 * k++); }
    L.t = t + 18 * sech; return L; }
  function trost(t) { const L = neuerLauf('lobby', 'lobby', t); L.sp.melodie.gain.value = 1; L.zp = null; [[4, 0, 0.3], [3, 0.38, 0.3], [2, 0.76, 0.3], [1, 1.14, 1.1]].forEach(([n, z, d], i) => ton(L, 'melodie', 'blas', L.ton + n, t + z, d, 0.8, { gleit: 1, vib: i === 3 })); ton(L, 'trommel', 'tomt', null, t + 1.14, null, 0.8); L.t = t + 2.5; return L; }

  // ---- Steuerung
  let alt = '', altLied = '';
  function setze(w) { W.zustand = w.zustand; W.int = w.int; W.karte = w.karte; W.seed = w.seed ?? 1; }
  function wechsel() {
    const z = W.zustand === 'rundenende' || W.zustand === 'ehrung' ? 'sieg' : W.zustand, lied = z === 'lobby' || z === 'niederlage' ? 'lobby' : W.karte in LIEDER ? W.karte : 'spiel', t = ctx.currentTime + 0.06, ident = z + '|' + lied; if (ident === alt) return; const vor = alt.split('|')[0]; alt = ident;
    if (z === 'aus' || z === 'laden') { beende(lauf, 0.25); lauf = null; return; }
    if (z === 'letzte10' && lauf && lauf.art === 'rennen') { lauf.art = 'letzte10'; lauf.eil = 1.09; lauf.hub = 2; lauf.form = []; lauf.teil = null; lauf.zaehl.C = 0; mische(lauf); return; } // ab dem nächsten Takt: schneller, einen Ton höher, Thema
    if (z === 'rennen' && vor === 'letzte10' && lauf && altLied === lied) { lauf.art = 'rennen'; lauf.eil = 1; lauf.hub = 0; lauf.form = []; lauf.teil = null; mische(lauf); return; }
    beende(lauf, z === 'lobby' ? 0.35 : z === 'intro' ? 0.2 : 0.035); altLied = lied;
    const frei = vor === 'letzte10' || vor === 'rennen' ? 0.7 : 0, hub = lauf?.hub || 0; if (z === 'sieg') lauf = fanfare(t + frei, hub); else if (z === 'niederlage') lauf = trost(t + frei + 0.1); else lauf = neuerLauf(lied, z === 'lobby' ? 'lobby' : z === 'intro' ? 'intro' : z === 'letzte10' ? 'letzte10' : 'rennen', z === 'lobby' ? t + 0.25 : t, z === 'lobby' ? 0.8 : 0.01);
  }
  function takt() {
    if (!fertig) return; wechsel(); if (!lauf) return; const t = ctx.currentTime; if (lauf.t < t - 0.4) lauf.t = t + 0.05; // nach Stillstand neu aufsetzen
    mische(lauf); /* beim Laden der nächsten Welt hakt der Rechner: dort weit vorausplanen */ let n = 0; const vor = lauf.art === 'lobby' || lauf.art === 'sieg' ? 3.2 : lauf.art === 'intro' ? 1.8 : 0.8; while (lauf.t < t + vor && n++ < 3) schreibeTakt(lauf);
  }
  const api = { bereit, takt, setze, get grundton() { return lauf ? lauf.ton + lauf.hub : 57; }, get lauf() { return lauf; }, nur: null, get tonzahl() { return zahl; } };
  return api;
}
