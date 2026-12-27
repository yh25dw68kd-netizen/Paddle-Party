// Gangarten nach echten Menschen: gemittelte Schrittzyklen aus der Bewegungsdatenbank der Carnegie Mellon University (mocap.cs.cmu.edu, frei verwendbar; erstellt mit Förderung NSF EIA-0196217).
// Gehen aus 11, Laufen aus 21, tiefer Seitschritt aus 5 Zyklen (Verteidiger beim Basketball). Je Kanal: Mittel, dann cos/sin der 1. bis 3. Oberwelle; Phase 0 = linker Fuß setzt auf
export const K = { hipP: 0, hipY: 1, hipR: 2, toP: 3, toY: 4, toR: 5, y: 6, hL: 7, hR: 10 };
const T = {
  geh: [[-.013, 0, 0, .013, -.011, 0, 0], [0, -.07, -.03, 0, 0, .003, -.004], [0, -.051, .064, 0, 0, -.01, .009], [.095, 0, 0, -.006, .003, 0, 0], [0, .111, -.018, 0, 0, -.002, .005], [0, .024, -.074, 0, 0, .011, -.011], [1.171, 0, 0, -.009, .001, 0, 0], [.082, -.014, .017, .001, -.005, -.003, .001], [-.945, -.065, .015, .024, -.018, -.002, .006], [.174, -.202, .041, .002, -.028, .001, .006]],
  lauf: [[.076, 0, 0, -.015, -.014, 0, 0], [0, .044, .014, 0, 0, -.002, .005], [0, -.034, .08, 0, 0, -.011, .021], [.122, 0, 0, .015, .042, 0, 0], [0, .088, -.123, 0, 0, 0, -.006], [0, -.004, -.092, 0, 0, .014, -.021], [1.149, 0, 0, -.004, -.035, 0, 0], [.002, .028, -.019, -.001, -.007, 0, .001], [-.567, -.025, .118, -.016, -.022, -.002, .004], [.198, -.069, .157, 0, .037, -.007, .007]],
  seit: [[.098, .021, .002, -.001, .001, 0, 0], [0, .031, -.063, .002, .013, 0, 0], [-.043, -.102, .027, -.004, .002, 0, 0], [.744, .031, .031, -.024, .001, 0, 0], [.045, .083, .038, .003, -.001, 0, 0], [.037, .158, .022, -.008, -.004, 0, 0], [1.021, .001, -.047, .001, -.003, 0, 0], [.579, -.02, -.078, -.007, -.009, 0, 0], [-.334, .015, -.069, .009, .028, 0, 0], [.379, .004, .033, -.005, .022, 0, 0], [-.418, -.048, .011, .009, -.004, 0, 0], [-.46, -.033, -.017, -.002, -.006, 0, 0], [.308, .004, .054, -.009, -.026, 0, 0]]
};
const C = new Float64Array(3), S = new Float64Array(3);
/** Kurven einer Gangart mit Gewicht w auf o aufaddieren. mw = Gewicht der Mittelwerte. Winkel im Bogenmaß, Hände in Armlängen (Brustkorb), y in Beinlängen */
export function gang(o, art, ph, w, mw = 1) {
  const L = T[art]; for (let k = 0; k < 3; k++) { const a = 6.283185307179586 * ph * (k + 1); C[k] = Math.cos(a); S[k] = Math.sin(a); }
  for (let i = 0; i < L.length; i++) { const f = L[i]; o[i] += w * (f[0] * mw + f[1] * C[0] + f[2] * S[0] + f[3] * C[1] + f[4] * S[1] + f[5] * C[2] + f[6] * S[2]); }
  /* die rechte Hand macht beim Gehen und Laufen dasselbe wie die linke, einen halben Schritt später */ if (L.length < 13) for (let i = 7; i < 10; i++) { const f = L[i]; o[i + 3] += w * (i === 7 ? -1 : 1) * (f[0] * mw - f[1] * C[0] - f[2] * S[0] + f[3] * C[1] + f[4] * S[1] - f[5] * C[2] - f[6] * S[2]); }
}
const VOR = [1, -1, -1, 1, -1, -1, 1];
/** Seitschritt nach links = gespiegelter Seitschritt nach rechts, gezählt ab dem Aufsetzen des rechten Fußes */
const Z = new Float64Array(13);
export function seitschritt(o, ph, links, off, w, mw) { if (!links) { gang(o, 'seit', ph, w, mw); return; } Z.fill(0); gang(Z, 'seit', ph - off, w, mw); for (let i = 0; i < 7; i++) o[i] += Z[i] * VOR[i]; for (let i = 0; i < 3; i++) { o[7 + i] += Z[10 + i] * (i ? 1 : -1); o[10 + i] += Z[7 + i] * (i ? 1 : -1); } }
