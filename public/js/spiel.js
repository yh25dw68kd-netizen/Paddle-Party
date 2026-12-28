// Verbindet Spielkern und Netz. Jedes Gerät sieht sich selbst vorne: wer im zweiten Team spielt, rechnet alles um 180° gedreht.
// Wer schlägt, entscheidet über seinen Schlag sofort am eigenen Gerät. Punkte zählt der Gastgeber.
import { pruefeSturz } from './sturzwahl.js'; import { seite, formatVon } from './match.js';
const r3 = (v) => Math.round(v * 1e3) / 1e3, PI = Math.PI;
export function onlinePartie(B, L, sp, ichId, o) {
  const ak = sp.ak, ich = ak.find((a) => a.id === ichId), q = ich.team ? -1 : 1, T = (t) => (q < 0 ? 1 - t : t); let m = null, z0 = null, warte = [], fertig = false;
  const da = (a) => !a.ki && !!L.person(a.id), rollen = () => { if (!m) return; m.fuehrt = L.gastgeber; m.a.forEach((a, i) => { const s = ak[i], mensch = da(s), mein = s.id === ichId; const ki = !mensch && !mein; if (ki && !a.ki) { a.ki = true; a.st = 0.6; a.e = { x: 0, y: 0, lauf: 0, halt: {}, drueck: {}, los: {} }; a.kd = {}; a.knopf = null; a.halt = false; if (!s.ki && !s.weg) { s.weg = true; o.weg?.(a.name); } } else if (!ki && a.ki && mensch) { a.ki = false; s.weg = false; } a.fern = mein ? false : mensch ? true : !L.gastgeber; }); };
  const packS = (s) => ({ n: s.n, x: r3(s.x * q), y: r3(s.y), z: r3(s.z * q), sx: r3(s.sx * q), sz: r3(s.sz * q), art: s.art, seit: s.seit, k: s.k, rot: r3(s.rot + (q < 0 ? PI : 0)), wand: s.wand || 0, dir: s.dir ? [r3(s.dir[0] * q), r3(s.dir[1] * q)] : 0, slice: s.slice ? 1 : 0 });
  const ausS = (s) => ({ n: s.n | 0, start: m.n, druck: m.n, x: s.x * q, y: s.y, z: s.z * q, sx: s.sx * q, sz: s.sz * q, art: s.art, seit: s.seit < 0 ? -1 : 1, k: s.k, rot: s.rot + (q < 0 ? PI : 0), wand: s.wand, dir: s.dir ? [s.dir[0] * q, s.dir[1] * q] : undefined, slice: !!s.slice, zx: 0, zy: 0, zn: -99 });
  const stand = () => ({ nr: m.nr, n: m.n, ...m.stand(q < 0) });
  const nimm = (d) => m.nimmStand(d, q < 0), vorher = () => { const s = m.vorP; if (q > 0) return s; const w = m.stand(); m.nimmStand(s); const r = m.stand(true); m.nimmStand(w); return r; };
  // ---------- senden
  const sende = (art, d) => {
    if (fertig) return; if (art === 'aushol' && !d.a.fern) L.ereignis('S', { i: d.a.i, nr: m.nr, s: packS(d.s) }); else if (art === 'luft' && !d.a.fern) L.ereignis('L', { i: d.a.i, nr: m.nr }); else if ((art === 'sturz' || art === 'stolper' || art === 'koerpernetz') && !d.a.fern) L.ereignis('R', { i: d.a.i, nr: m.nr, w: art, v: r3(d.v || 0), x: r3(d.nx || 0), z: r3(d.nz || 0), f: d.w || 0 });
    else if (art === 'schlag' && !d.fern) { const b = m.ball; L.ereignis('H', { i: d.a.i, nr: m.nr, n: m.n, sl: m.schlaege - 1, b: [b.x * q, b.y, b.z * q, b.vx * q, b.vy, b.vz * q, b.wx * q, b.wy, b.wz * q, b.s], hup: b.hup || 0, k: d.k, sk: d.s.k, art: d.s.art, seit: d.s.seit, p: r3(d.p), perf: d.perfekt ? 1 : 0, tempo: r3(d.tempo), auf: d.k === 'aufschlag' ? 1 : 0, v: m.versuch }); }
    else if (m.fuehrt) { if (art === 'aufbau') L.ereignis('Z', stand()); else if (art === 'bereit') L.ereignis('A', { nr: m.nr }); else if (art === 'punkt') L.ereignis('P', { nr: m.nr, team: T(d.team), grund: d.grund, a: d.a ? d.a.i : -1, gut: d.gut ? 1 : 0, vor: vorher() }); else if (art === 'let') L.ereignis('N', { nr: m.nr }); else if (art === 'seite') L.ereignis('Q', { nr: m.nr, li: d.li ? 1 : 0 }); else if (art === 'fehler') L.ereignis('F', { nr: m.nr, grund: d.grund }); }
  };
  // ---------- empfangen
  const tu = (art, d, p) => {
    if (!m || fertig) return true; const vomHost = p.peer === L.host?.peer; if (art === 'Z') { if (vomHost && !m.fuehrt && d.nr >= m.nr) { nimm(d); if (d.nr > m.nr) { m.nr = d.nr - 1; m.aufbau(d.nr - 1 > 1 && Math.abs(d.n - m.n) > 400); } } return true; }
    if (d.nr < m.nr) return true; if (d.nr > m.nr) return false; const a = m.a[d.i];
    if (art === 'S') { if (a?.fern) { a.schlag = ausS(d.s); if (a.schlag.art === 'aufschlag') { const b = m.ball; m.zu = 'aufschlag'; b.y = 1.02; b.vy = 0; b.tot = false; b.raus = false; } m.melde('aushol', { a, s: a.schlag }); } }
    else if (art === 'L') { if (a?.fern) { a.schlag = null; a.nach = 0.45; m.melde('luft', { a }); } }
    else if (art === 'R') { if (a?.fern) { if (d.w === 'koerpernetz') { m.melde('koerpernetz', { a, v: +d.v || 3 }); if (m.fuehrt) m.punkt(1 - a.team, 'Netzberührung', a); } else if (d.w === 'sturz' || d.w === 'stolper') { const w = d.w === 'sturz' ? pruefeSturz(d.f) || { sorte: 'vorn', s: 1, dur: 1.9 } : null; if (w) { a.schlag = null; m.legHin(a, w); a.liegt -= 0.08; } m.melde(d.w, { a, nx: +d.x || 0, nz: +d.z || 0, v: +d.v || 2.5, w }); } } }
    else if (art === 'H') { if (d.n > m.n && d.n - m.n < 240) return false; /* unsere Uhr ist noch nicht so weit */ if (a?.fern && Array.isArray(d.b) && d.b.length === 10 && d.b.every(Number.isFinite)) { const b = d.b; m.fernTreffer({ ...d, perf: !!d.perf, auf: !!d.auf, b: [b[0] * q, b[1], b[2] * q, b[3] * q, b[4], b[5] * q, b[6] * q, b[7], b[8] * q, b[9]] }); } }
    else if (vomHost && !m.fuehrt) { if (art === 'A') { if (m.zu === 'vorbereitung') m.bereitFest(); } else if (art === 'P') { if (m.zu !== 'punkt') { m.zu = 'ballwechsel'; m.offen = null; if (d.vor && typeof d.vor === 'object') nimm(d.vor); m.punktFest(T(d.team), String(d.grund).slice(0, 40), m.a[d.a] || null, !!d.gut); } } else if (art === 'F') { if (m.zu !== 'punkt') { m.zu = 'ballwechsel'; m.fehlerFest(String(d.grund).slice(0, 40)); } } else if (art === 'N') { if (m.zu !== 'punkt') { m.zu = 'ballwechsel'; m.letFest(); } } else if (art === 'Q') m.waehleSeite(!!d.li); } else if (art === 'W' && m.fuehrt) { const w = m.a.find((a) => a.id === p.id); if (w && w.team !== m.aufTeam) m.waehleSeite(!!d.li); } return true;
  };
  L.beiEreignis = (art, d, p) => { if (!m) return; if (art === 'A' && Array.isArray(d)) { const a = m.a[d[0]]; if (a?.fern && d.every(Number.isFinite) && (!a.netz || d[1] >= a.netz.n || a.netz.n - d[1] > 200)) a.netz = { n: d[1], x: d[2] * q, z: d[3] * q, vx: d[4] * q, vz: d[5] * q }; return; } if (warte.length || !tu(art, d, p)) { warte.push([art, d, p, performance.now()]); } };
  L.beiWechsel = () => { rollen(); if (!L.gastgeber && L.host?.q.z?.[0] === sp.nr) z0 = L.host.q.z[1]; };
  m = B.starte({ ort: sp.ort, ...formatVon(sp.laenge, sp.zaehl), hilfe: o.hilfe, fuehrt: L.gastgeber, warteFern: 24, start: { aufTeam: T(sp.at) }, spieler: ak.map((a) => ({ id: a.id, name: a.name, look: a.look, li: a.li, outfit: a.outfit, st: a.st, ki: a.ki, team: T(a.team), ich: a.id === ichId, fern: a.id !== ichId })) }, { online: true, vor: null, ereignis: (art, d) => { sende(art, d); o.ereignis(art, d); } });
  m.ball.q = q; rollen(); L.beiWechsel(); let lz = 0, t0 = performance.now();
  return {
    m, /** Seite beim Entscheidungspunkt: Gastgeber entscheidet, Gäste schicken ihren Wunsch */ waehle(li) { if (m.fuehrt) m.waehleSeite(li); else L.ereignis('W', { nr: m.nr, li: li ? 1 : 0 }); }, get laeuft() { return z0 != null; }, ende() { fertig = true; L.beiEreignis = () => {}; L.beiWechsel = () => {}; },
    /** gemeinsamer Takt in Schritten oder null, solange noch gewartet wird */
    takt(dt) {
      const uhr = L.uhrzeit(dt); if (z0 == null) { if (L.gastgeber && (L.bereitAlle ? performance.now() - t0 > 3400 : performance.now() - t0 > 9000)) { z0 = Math.round(uhr + 350); L.sende({ z: [sp.nr, z0] }); } return m.n; }
      for (let i = 0; i < warte.length;) { const [art, d, p, t] = warte[i]; if (tu(art, d, p) || performance.now() - t > 4000) warte.splice(i, 1); else break; }
      if (m.n - lz >= 3 || m.n < lz) { lz = m.n; L.akteure(m.a.filter((a) => !a.fern).map((a) => [a.i, m.n, r3(a.x * q), r3(a.z * q), r3(a.vx * q), r3(a.vz * q), 0])); } return Math.max(0, (uhr - z0) * 0.06);
    },
  };
}
export { seite };
