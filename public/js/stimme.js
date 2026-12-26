// Stimmen der Spieler: selten ein leises Stöhnen, ab und zu ein kurzer Laut beim Smash, fast nie ein kleines „Yes“. Kein Atmen. Echte Aufnahmen (stimmbogen.js), je Figur eigene Tonlage.
import { entpacke } from './aussehen.js';
const { random, max, min, hypot } = Math, z = (a, b) => a + random() * (b - a);
export function baueStimmen(ton) {
  let A = [], m = null, demo = true, jub = 0; const V = new Map();
  const ruf = (a, was, vol, delay = 0) => { const v = V.get(a); if (!v || demo) return; ton.fx(was + '_' + v.g, { x: a.x, y: 1.6, z: a.z, vol: vol * v.nah, pitch: v.h * z(0.97, 1.03), delay }); };
  return {
    neu(A_, m_, demo_) { A = A_; m = m_; demo = demo_; V.clear(); jub = -1e6; A.forEach((a) => { const o = entpacke(a.look), weib = !!o.weib, q = ((Math.imul((a.look | 0) + 3, 2654435761) >>> 8) % 100) / 100; V.set(a, { g: weib ? 'f' : 'm', h: (weib ? 0.90 : 0.80) + q * 0.16 - ((o.cm || 178) - (weib ? 168 : 180)) * 0.002, nah: a.ich ? 1 : a.team === 0 ? 0.75 : 0.55, letzt: -999 }); }); },
    weg() { A = []; m = null; V.clear(); },
    schlag(a, k, tempo) {
      const v = V.get(a); if (!v || demo) return; const hart = k === 'smash' || k === 'kick'; 
      const lang = m.n - v.letzt > 60 * 5; if (lang && (hart ? random() < 0.22 : tempo > 22 && random() < 0.10)) { ruf(a, 'ruf', hart ? 0.42 + 0.14 * min(1, max(0, (tempo - 18) / 10)) : 0.32); v.letzt = m.n; }
      else if (tempo > 14 && lang && random() < 0.07) { ruf(a, 'ach', 0.34); v.letzt = m.n; }
    },
    hecht(a) { if (random() < 0.5) ruf(a, 'ach', 0.5, 0.10); },
    /** Jubel ist Sache der Hände. Höchstens ein kleines „Yes“, und das alle paar Partien einmal */
    punkt(d) {
      if (demo || m.n - jub < 60 * 240) return; const toll = d.match || (d.gut && (d.n >= 9 || d.art?.k === 'smash' || d.art?.k === 'kick')), a = A.find((q) => q.team === d.team && V.get(q)?.g === 'm'); if (a && random() < (d.match ? 0.25 : toll ? 0.05 : 0)) { ruf(a, 'jub', 0.30, 0.35); jub = m.n; }
    },
  };
}
