// Außerhalb des Ballwechsels führt dieses Modul einzelne Figuren selbst: durchs Glas fliegen, nach der Partie feiern und abklatschen. Der Spielkern steht so lange.
import { THREE, clamp, lerp, ss } from '../kern/js/kern.js'; import './rfposen.js';
import { halte, weg, eigener, zelle, LOCH, imLoch } from './hallenplan.js'; import { LOECHER } from './physik.js'; import { baueJubel } from './jubel.js';
const { sin, cos, PI, abs, hypot, max, min, random, atan2, sign, exp } = Math; const z_ = (a, b) => a + random() * (b - a), wk = (a, b) => { const d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export function baueFrei({ G, W, ton, scherben, stimme = () => {}, staub = () => {}, tapper = () => {} }) {
  const T = G.teile, F = [], JB = baueJubel({ ton }); let nachher = null;
  const setz = (f, st, act = null) => { f.st = st; f.t = 0; f.act = act; };
  /** Ab jetzt führt dieses Modul */ const nimm = (a) => { let f = F.find((q) => q.a === a); if (f) return f; f = a.f = { a, x: a.x, y: 0, z: a.z, vx: a.vx || 0, vy: 0, vz: a.vz || 0, rot: a.rot, st: 'frei', t: 0, act: null, sch: true, dreh: 0, prallT: 9, x0: a.x, z0: a.z, plan: null }; a.sf.an = null; a.sf.act = null; a.act = null; a.schau = null; a.schlag = null; F.push(f); return f; };
  /** zurück an den Spielkern */ const gib = (f) => { const a = f.a; F.splice(F.indexOf(f), 1); a.f = null; Object.assign(a, { x: f.x, z: f.z, rot: f.rot, vx: 0, vz: 0, px0: null, innen: eigener(f.x, f.z), liegt: 0, act: null, handZiel: null, schauZ: null }); };
  const lauf = (f, vx, vz, dt, q = 17) => { const ex = vx - f.vx, ez = vz - f.vz, l = hypot(ex, ez), k = l > q * dt ? q * dt / l : 1; f.vx += ex * k; f.vz += ez * k; if (hypot(f.vx, f.vz) > 0.5 && f.st === 'frei') f.rot += wk(f.rot, atan2(f.vx, f.vz)) * (1 - exp(-11 * dt)); };
  const schau = (f, x, z, dt, q = 8) => { f.rot += wk(f.rot, atan2(x - f.x, z - f.z)) * (1 - exp(-q * dt)); };
  const geh = (f, zx, zz, v, dt) => { const [wx, wz] = weg(f.x, f.z, zx, zz), dx = wx - f.x, dz = wz - f.z, d = hypot(dx, dz) || 1e-3, r = hypot(zx - f.x, zz - f.z), w = r < 0.7 ? min(v, r * 4) : v; lauf(f, dx / d * w, dz / d * w, dt); return r; };
  // ---------- Glas bricht
  /** Glasscheibe an dieser Stelle der Käfigwand oder null (Gitter, Tor) */ function scheibe(x, z, quer) { const hx = zelle(0, 0).hw; if (quer) { if (abs(x) > hx - 0.05) return null; return { x: clamp(Math.floor((x + hx) / 2) * 2 + 1 - hx, -hx + 1, hx - 1), z: sign(z) * 10, quer: true, h: 3 }; } const az = abs(z); if (az < 6.05 || az > 9.95) return null; return { x: sign(x) * hx, z: sign(z) * (az > 8 ? 9 : 7), quer: false, h: az > 8 ? 3 : 2 }; }
  function bricht(a, quer, vx, vz) { const s = scheibe(a.x, a.z, quer); if (!s || LOCH.length || JB.an) return false; const f = nimm(a), v = max(4.6, hypot(vx, vz)), nx = quer ? 0 : sign(f.x), nz = quer ? sign(f.z) : 0, tx = quer ? vx : 0, tz = quer ? 0 : vz; f.hx = f.x; f.hz = f.z; f.plan = 'glas'; f.sucht = 0; if (quer) f.x = clamp(f.x, s.x - 0.55, s.x + 0.55); else f.z = clamp(f.z, s.z - 0.55, s.z + 0.55); LOCH.push(s); LOECHER.push(s); W.glasWeg(s.x, s.z); scherben.platze(s.x, s.z, s.h, quer, 1.15, quer ? f.x - s.x : f.z - s.z, nx * v + tx, nz * v + tz); a.en = max(0, (a.en ?? 1) - 0.027); setz(f, 'flug', { n: 'fallArt', sorte: 'flug', t: 0, dur: 1, dauer: true, s: 1, z1: random() - 0.5, z2: random() - 0.5 }); f.vx = nx * v * 0.92 + tx * 0.5; f.vz = nz * v * 0.92 + tz * 0.5; f.vy = 1.9; f.rot = atan2(f.vx, f.vz); f.dreh = z_(-0.7, 0.7); ton.fx('glasbruch', { x: s.x, y: 1.2, z: s.z }); ton.fx('scheibe', { x: s.x, y: 1.2, z: s.z, staerke: 1 }); stimme(a); return true; }
  /** Zum nächsten Spielzug sitzt eine neue, blitzsaubere Scheibe drin */ function heil() { scherben.leer(); if (!LOCH.length) return; for (const l of LOCH) W.scheibeNeu(l); LOCH.length = 0; LOECHER.length = 0; W.glasHeil(); }
  // ---------- Körper
  function koerper(f, dt) {
    f.t += dt; f.prallT += dt; const a = f.act; if (a && !a.dauer) a.t += dt; const x0 = f.x, z0 = f.z;
    if (f.st === 'flug') { f.vy -= 9.81 * dt; f.rot += f.dreh * dt; f.y += f.vy * dt; if (f.y <= 0) { f.y = 0; f.vy = 0; ton.fx('kick', { x: f.x, z: f.z, vol: 0.4 }); T.staub(f.x, 0, f.z, 8, 0.9, { farbe: ['#8b8f96', '#6f747c'], gr: 0.2, le: 0.5, hoch: 0.4 }); setz(f, 'liegt', { n: 'fallArt', t: 0.5, dur: 0.62, sorte: 'koV', dauer: true, s: 1, z1: random() * 2 - 1, z2: random() * 2 - 1, z3: random() * 2 - 1 }); staub(f.a, 0.5); } }
    else if (f.st === 'liegt') { const k = exp(-4 * dt); f.vx *= k; f.vz *= k; if (f.t > 1.5) { f.vx = f.vz = 0; setz(f, 'auf', { n: 'fallArt', sorte: 'vorn', t: 0.85, dur: 2.0, s: 1 }); } }
    else if (f.st === 'auf') { f.vx = f.vz = 0; if (a.t >= a.dur - 0.05) setz(f, 'klopft', { n: 'mbAbklopfen', t: 0, dur: 2.7 }); } else if (f.st === 'klopft') { f.vx = f.vz = 0; if (f.t > 2.6) { setz(f, 'frei'); staub(f.a, -0.35); } }
    const vx = f.vx, vz = f.vz; f.x += vx * dt; f.z += vz * dt; if (halte(f, x0, z0, f.st === 'liegt' || f.st === 'auf' ? 0.4 : 0.3, f.st === 'flug' ? f.y : 0, 0) && f.prallT > 0.5 && eigener(x0, z0)) { const quer = 10 - abs(f.z) < zelle(0, 0).hw - abs(f.x), an = quer ? abs(vz) : abs(vx); if (an > 1.6 && scheibe(f.x, f.z, quer)) { f.prallT = 0; tapper(f.a, f.x, f.z, quer, an); } }
  }
  const R = {
    JB, bricht, heil, get an() { return F.length > 0; }, get jubelt() { return !!nachher; }, fuehrt: (a) => !!a.f && F.includes(a.f),
    /** nach dem letzten Punkt; danach fertig(Orte) */ jubel(A, team, S, s_, va, fertig) { for (const f of [...F]) gib(f); for (const a of A) nimm(a); JB.los(A, team, S, s_, va); nachher = fertig; },
    ende() { JB.ende(); nachher = null; for (const f of [...F]) gib(f); },
    schritt(dt) {
      scherben.schritt(dt); if (nachher) { JB.zeit(dt); if (JB.stufe >= 5) { const f_ = nachher; nachher = null; const wo = new Map(F.map((f) => [f.a, { x: f.x, z: f.z, rot: f.rot, vx: f.vx, vz: f.vz }])); JB.ende(); for (const f of [...F]) gib(f); f_(wo); return; } }
      for (const f of [...F]) { if (nachher) JB.schritt(f, dt, { geh, lauf, schau }); else if (f.plan === 'glas' && f.st === 'frei') { const r = geh(f, f.hx, f.hz, 3.2, dt); if (r < 0.3 || (f.sucht += dt) > 12) gib(f); } if (F.includes(f)) koerper(f, dt); }
    },
    zeichne(a, dt) { const f = a.f, frei = f.st === 'frei', v = hypot(f.vx, f.vz); a.px = f.x; a.pz = f.z; a.prot = f.rot; a.vx = frei ? f.vx : 0; a.vz = frei ? f.vz : 0; a.sf.update(dt, { x: f.x, z: f.z, rot: f.rot, vx: a.vx, vz: a.vz, boden: f.y, jetzt: 0, team: a.team, act: f.act, haltung: null, blick: a.schauZ || (v > 0.5 ? { x: f.x + f.vx * 2, y: 1.35, z: f.z + f.vz * 2 } : null), bereit: 0, locker: true, ballHand: a.handZiel || null, muede: a.mued || 0 }); a.sf.sch.visible = f.sch; },
  }; void lerp; void ss; void imLoch; return R;
}
