// Stimmen der Spieler: Atmen je nach Anstrengung, leises Stöhnen beim Schlagen, Schrei beim Smash, kurzer Jubel. Echte Aufnahmen (stimmbogen.js), je Figur eigene Tonlage.
import { entpacke } from './aussehen.js';
const { random, max, min, hypot } = Math, z = (a, b) => a + random() * (b - a);
export function baueStimmen(ton) {
  let A = [], m = null, demo = true; const V = new Map();
  const ruf = (a, was, vol, delay = 0) => { const v = V.get(a); if (!v || demo) return; ton.fx(was + '_' + v.g, { x: a.x, y: 1.6, z: a.z, vol: vol * v.nah, pitch: v.h * z(0.97, 1.03), delay }); v.at = max(v.at, delay + 0.7); };
  return {
    neu(A_, m_, demo_) { A = A_; m = m_; demo = demo_; V.clear(); A.forEach((a) => { const o = entpacke(a.look), weib = !!o.weib, q = ((Math.imul((a.look | 0) + 3, 2654435761) >>> 8) % 100) / 100; V.set(a, { g: weib ? 'f' : 'm', h: (weib ? 0.90 : 0.80) + q * 0.16 - ((o.cm || 178) - (weib ? 168 : 180)) * 0.002, nah: a.ich ? 1 : a.team === 0 ? 0.75 : 0.55, puste: 0.05, at: 1 + random(), ein: false, letzt: -9 }); }); },
    weg() { A = []; m = null; V.clear(); },
    schlag(a, k, tempo) {
      const v = V.get(a); if (!v || demo) return; const hart = k === 'smash' || k === 'kick'; v.puste = min(1, v.puste + (hart ? 0.16 : 0.05)); const lang = m.n - v.letzt > 60 * 2.2;
      if (hart || (tempo > 22 && random() < 0.55)) { ruf(a, 'ruf', hart ? 0.85 + 0.15 * min(1, max(0, (tempo - 18) / 10)) : 0.6); v.letzt = m.n; }
      else if (tempo > 11 && lang && random() < 0.25 + 0.35 * v.puste) { ruf(a, 'ach', 0.5 + 0.3 * v.puste); v.letzt = m.n; }
      else if (random() < 0.7) ruf(a, 'aus', 0.35 + 0.4 * v.puste);
    },
    hecht(a) { const v = V.get(a); if (v) v.puste = min(1, v.puste + 0.2); ruf(a, 'ach', 0.9, 0.10); },
    punkt(d) {
      if (demo) return; const G = A.filter((a) => a.team === d.team), toll = d.match || (d.gut && (d.n >= 9 || d.art?.k === 'smash' || d.art?.k === 'kick'));
      G.forEach((a, i) => { if (d.match || toll ? i === 0 || random() < 0.6 : i === 0 && d.gut && random() < 0.3) ruf(a, 'jub', d.match ? 0.9 : toll ? 0.65 : 0.4, 0.22 + i * z(0.18, 0.4)); });
      const q = A.filter((a) => a.team !== d.team)[0]; if (q && random() < 0.4) ruf(q, 'aus', 0.6, z(0.5, 0.9));
    },
    schritt(dt) {
      if (demo || !m) return; for (const a of A) { const v = V.get(a), s = hypot(a.vx, a.vz); v.puste += (min(1, s / 5.2) * 0.9 + 0.05 - v.puste) * dt * (s > 2.4 ? 0.10 : 0.045); if ((v.at -= dt) > 0) continue;
        const p = max(0, v.puste); if (v.ein) { ruf(a, 'ein', 0.12 + 0.5 * p); v.at = z(0.42, 0.55) + (1 - p) * 0.35; } else { ruf(a, 'aus', 0.10 + 0.62 * p); v.at = z(0.50, 0.65) + (1 - p) * 1.1; } v.ein = !v.ein; }
    },
  };
}
