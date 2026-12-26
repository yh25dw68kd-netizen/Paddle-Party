// Welcher Sturz passt? Ohne Grafik, läuft auch in node. Die Abläufe selbst stehen in sturz.js
const { sin, cos, abs, random } = Math;
export const DAUER = {vorn: 1.95, rolle: 1.42, seit: 1.85, rueck: 2.05, dreh: 1.4, knie: 1.1, netzUeber: 3.05, netzFuss: 3.0};
/** Passenden Sturz wählen. a: Akteur mit rot, vx, vz; (nx, nz) Stoßrichtung im Feld, v Stoßtempo. Gibt {sorte, s, dur, z1, z2, z3} */
export function waehle(a, nx, nz, v = 3, netz = false) {
  const z = () => random() * 2 - 1, s_ = sin(a.rot), c_ = cos(a.rot), gx = a.vx * 0.5 + nx * (1.2 + v * 0.35), gz = a.vz * 0.5 + nz * (1.2 + v * 0.35), vorn = gx * s_ + gz * c_, links = gx * c_ - gz * s_, l = Math.hypot(vorn, links) || 1, f = vorn / l; let L; if (netz) L = v > 4.6 ? ['netzUeber', 'netzUeber', 'netzFuss'] : ['netzUeber', 'netzFuss']; else if (f > 0.55) L = Math.hypot(a.vx, a.vz) > 3.4 ? ['rolle', 'vorn', 'rolle', 'seit'] : ['vorn', 'knie', 'seit']; else if (f < -0.5) L = ['rueck', 'rueck', 'dreh']; else L = ['seit', 'seit', 'dreh', 'knie'];
  const M = L.filter((n) => n !== a.sturzAlt); const sorte = (M.length ? M : L)[(random() * (M.length || L.length)) | 0]; a.sturzAlt = sorte; return { sorte, s: abs(links) > 0.25 * l ? (links > 0 ? 1 : -1) : random() < 0.5 ? 1 : -1, dur: Math.round(DAUER[sorte] * (0.90 + random() * 0.18) * 100) / 100 };
}
/** Angaben aus dem Netz oder einer Aufzeichnung prüfen */
export const pruefeSturz = (w) => (w && DAUER[w.sorte] ? { sorte: w.sorte, s: w.s < 0 ? -1 : 1, dur: Math.min(3.6, Math.max(0.8, +w.dur || DAUER[w.sorte])) } : null);
/** Wie viel Schwung je Schritt bleibt: abrollen trägt weit, auf dem Bauch bremst der Sand */
export const GLEIT = { rolle: 0.970, vorn: 0.935, seit: 0.93, dreh: 0.94, knie: 0.93, rueck: 0.93, netzUeber: 0.80, netzFuss: 0.80 };
