import { PALA } from './pala.js'; // Aussehen einer Figur. Alles steckt in einer einzigen Zahl ("look"), damit es ohne Umbau durch Lobby, Rangliste und Speicher wandert.
// 0 bis 11: fertige Gesichter aus dem Baukasten. Ab 100: selbst gebaute Figur.
/** die zwölf fertigen Gesichter der Figuren (hier noch einmal, damit die Oberfläche nicht auf die 3D-Teile warten muss) */
const LOOKS = [
  { haut: 0, haar: 3, frisur: 'h_kurz', kopf: 'kn_m1' }, { haut: 1, haar: 1, frisur: 'h_zopf', kopf: 'kn_m2', breite: 0.94 }, { haut: 4, haar: 0, frisur: 'h_locken', kopf: 'kn_m1' }, { haut: 0, haar: 4, frisur: 'h_wirr', bart: 'b_voll', kopf: 'kn_m2', breite: 1.08 },
  { haut: 2, haar: 0, frisur: 'h_dutt', kopf: 'kn_m1', breite: 0.95 }, { haut: 3, haar: 0, frisur: 'h_flat', bart: 'b_ziege', kopf: 'kn_m2' }, { haut: 0, haar: 5, frisur: 'h_kranz', bart: 'b_schnauz', kopf: 'kn_alt', breite: 1.1, bauch: 1.12 }, { haut: 1, haar: 2, frisur: 'h_lang', kopf: 'kn_m1', breite: 0.94 },
  { haut: 5, haar: 0, frisur: 'h_kurz', kopf: 'kn_m2', breite: 1.04 }, { haut: 0, haar: 2, frisur: 'h_seite', bart: 'b_schnauz', kopf: 'kn_m1' }, { haut: 2, haar: 1, frisur: 'h_flecht', kopf: 'kn_m2', breite: 0.95 }, { haut: 1, haar: '#d2418e', frisur: 'h_iro', kopf: 'kn_m1' },
];
export const HAUT = ['#f3d0b5', '#e9bd9d', '#d9a67f', '#bd8560', '#9a6643', '#6f452d', '#4d2f20', '#38211a'];
export const HAAR = ['#14100d', '#2b1c13', '#53361f', '#b98d4f', '#dfc386', '#96441f', '#8d8a86', '#d2418e'];
export const FRISUR = [[null, 'Glatze'], ['h_buzz', 'Buzz Cut'], ['h_kurz', 'Kurz'], ['h_seite', 'Scheitel'], ['h_straehnen', 'Undercut'], ['h_wirr2', 'Strubbel'], ['h_wirr', 'Wild'], ['h_flat', 'Flat Top'], ['h_locken', 'Locken'], ['h_afro', 'Afro'], ['h_bob', 'Bob'], ['h_lang', 'Lang'], ['h_zopf', 'Zopf'], ['h_flecht', 'Geflochten'], ['h_dutt', 'Dutt'], ['h_dreads', 'Dreads'], ['h_iro', 'Irokese'], ['h_kranz', 'Haarkranz']];
export const BART = [[null, 'Keiner'], ['b_drei', 'Dreitagebart'], ['b_kurz', 'Kurzer Vollbart'], ['b_voll', 'Vollbart'], ['b_lang', 'Langer Bart'], ['b_rund', 'Rundbart'], ['b_ziege', 'Kinnbart'], ['b_schnauz', 'Schnauzer'], ['b_zwirbel', 'Zwirbelbart'], ['b_kotel', 'Koteletten']];
export const BRILLE = [[null, 'Keine'], ['brille', 'Brille'], ['sonnenbrille', 'Sonnenbrille']];
export const GESICHT = [['kn_m1', 'Schmal'], ['kn_m2', 'Breit'], ['kn_alt', 'Reif']];
export const KOERPER = [['', 'Männlich'], ['', 'Weiblich']];
/** Outfits: [Name, Trikot, Akzent, Muster, Kragen, Hose, Socken, Bund und Schweißband]. Muster siehe figur.js: 0 glatt, 1 Nadelstreifen breit, 2 Ringel, 3 halb, 4 Ärmel, 5 Schärpe, 6 Brustband, 7 Mittelstreifen, 8 feine Streifen, 9 Karo */
export const OUTFIT = [['Klassisch', '#eceae4', '#1b5f8c', 6, '#1b5f8c', '#152534', '#e9e7e1', '#1b5f8c'], ['Koralle', '#d8492f', '#f0e9df', 0, '#1d1a20', '#1d1a20', '#e9e7e1', '#d8492f'], ['Nacht', '#16202e', '#d9f04a', 4, '#d9f04a', '#16202e', '#16202e', '#d9f04a'], ['Pinie', '#1f5a45', '#efe7d2', 5, '#efe7d2', '#efe9dc', '#efe9dc', '#1f5a45'], ['Sonne', '#f0b62f', '#23324a', 4, '#23324a', '#23324a', '#f3efe4', '#f0b62f'], ['Beere', '#7a2748', '#f2c6cf', 6, '#f2c6cf', '#2b1a24', '#f2e9ea', '#7a2748'], ['Himmel', '#8fc7e8', '#ffffff', 8, '#ffffff', '#f4f4f0', '#ffffff', '#2f7fd0'], ['Ringel', '#f3efe6', '#22324a', 2, '#22324a', '#22324a', '#f3efe6', '#22324a'], ['Minze', '#a9dcc6', '#1c3b38', 3, '#1c3b38', '#1c3b38', '#f0f4f1', '#1c3b38'], ['Schwarz', '#1b1c1f', '#6d727a', 7, '#6d727a', '#1b1c1f', '#1b1c1f', '#f1efe9'], ['Lavendel', '#b7a6dc', '#3a2c63', 5, '#3a2c63', '#3a2c63', '#f1edf8', '#3a2c63'], ['Orange', '#ee7a2b', '#fff3df', 4, '#fff3df', '#33261f', '#fff3df', '#ee7a2b'], ['Weiß', '#f4f3ee', '#d3d8da', 0, '#c9cfd2', '#f4f3ee', '#f4f3ee', '#c9cfd2'], ['Kobalt', '#2147c4', '#ff7a5c', 3, '#ff7a5c', '#13245e', '#ffffff', '#ff7a5c'], ['Sand', '#d6c3a1', '#7b5a3a', 7, '#7b5a3a', '#7b5a3a', '#f2ead9', '#7b5a3a'], ['Retro', '#c23b3b', '#f3e6c8', 1, '#f3e6c8', '#f3e6c8', '#f3e6c8', '#c23b3b']];
export const kleidung = (i) => { const [, oben, oben2, muster, kragen, hose, stutzen, stutzen2] = OUTFIT[((i | 0) % OUTFIT.length + OUTFIT.length) % OUTFIT.length]; return { oben, oben2, muster, kragen, hose, hose2: oben2, stutzen, stutzen2 }; };
/** Wer noch keins gewählt hat, bekommt eines, das immer gleich bleibt */ const vorgabe = (look) => (Math.imul((look % 4294967296) ^ 0x5bd1, 2654435761) >>> 8) % OUTFIT.length;
const FRAU = new Set([1, 4, 7, 10]);
export const CM = [150, 205], KG = [45, 130];
// Feste Plätze je Merkmal, damit neue Frisuren oder Bärte gespeicherte Figuren nicht verändern
const FELD = [['haut', 8], ['haar', 10], ['frisur', 20], ['bart', 12], ['brille', 3], ['gesicht', 3], ['cm', 56, 150], ['kg', 86, 45], ['weib', 2]], AB = 400000000, FELD3 = [...FELD, ['outfit', 16]], AB3 = 3000000000, FELD4 = [...FELD3, ['schlaeger', 20]], AB4 = 100000000000;
/** erste Fassung (26. Dezember 2026): andere Reihenfolge, weniger Bärte. Wird beim Lesen übersetzt */
const FELD1 = [['haut', 8], ['haar', 8], ['frisur', 14], ['bart', 4], ['brille', 3], ['gesicht', 3], ['cm', 56, 150], ['kg', 86, 45], ['weib', 2]], F1 = [null, 'h_kurz', 'h_flat', 'h_seite', 'h_wirr', 'h_wirr2', 'h_locken', 'h_lang', 'h_zopf', 'h_flecht', 'h_dutt', 'h_iro', 'h_straehnen', 'h_kranz'], B1 = [null, 'b_schnauz', 'b_ziege', 'b_voll'];
const menge = (F) => F.reduce((p, f) => p * f[1], 1), MAX1 = 100 + menge(FELD1) - 1; const MAX2 = AB + menge(FELD) - 1; const MAX3 = AB3 + menge(FELD3) - 1; export const MAX = AB4 + menge(FELD4) - 1;
const finde = (L, n) => Math.max(0, L.findIndex((e) => e[0] === (n ?? null)));
const zahl = (v) => (typeof v === 'number' && isFinite(v) ? Math.trunc(v) : 0);
/** gültige look-Zahl oder 0 */
export const pruefe = (v) => { v = zahl(v); return v < 0 || v > MAX || (v > 11 && v < 100) || (v > MAX1 && v < AB) || (v > MAX2 && v < AB3) || (v > MAX3 && v < AB4) ? 0 : v; };
export const packe = (o) => { let n = 0, k = 1; for (const [f, m, ab = 0] of FELD4) { n += Math.min(m - 1, Math.max(0, zahl(o[f]) - ab)) * k; k *= m; } return n + AB4; };
/** nur der Mensch, ohne Outfit und Schläger: Gang, Stil und Schuhe hängen daran, nicht an dem, was er gerade trägt */ export const mensch = (look) => { look = pruefe(look); return look >= AB4 ? AB + (look - AB4) % menge(FELD) : look >= AB3 ? AB + (look - AB3) % menge(FELD) : look; };
/** Schläger, solange noch keiner gewählt ist */ const leih = (look) => (Math.imul((look % 4294967296) ^ 0x2f3d, 2246822519) >>> 9) % PALA.length;
/** look-Zahl → Bauteile. Fertige Gesichter werden in die nächstliegende eigene Figur übersetzt */
export function entpacke(look) {
  look = pruefe(look); const o = {}; if (look >= 100) { const alt = look < AB, neu = look >= AB3, mit = look >= AB4; let n = look - (alt ? 100 : mit ? AB4 : neu ? AB3 : AB); for (const [f, m, ab = 0] of alt ? FELD1 : mit ? FELD4 : neu ? FELD3 : FELD) { o[f] = n % m + ab; n = Math.floor(n / m); } if (alt) { o.frisur = finde(FRISUR, F1[o.frisur]); o.bart = finde(BART, B1[o.bart]); } o.haut = Math.min(o.haut, HAUT.length - 1); o.haar = Math.min(o.haar, HAAR.length - 1); o.frisur = Math.min(o.frisur, FRISUR.length - 1); o.bart = Math.min(o.bart, BART.length - 1); if (!neu) o.outfit = vorgabe(look); o.schlaeger = mit ? o.schlaeger % PALA.length : leih(look); return o; }
  const L = LOOKS[look], b = L.breite || 1; return { haut: Math.min(7, L.haut + 1), haar: typeof L.haar === 'string' ? 7 : [0, 1, 2, 3, 5, 6][L.haar], frisur: finde(FRISUR, L.frisur), bart: finde(BART, L.bart), brille: 0, gesicht: finde(GESICHT, L.kopf), cm: 178, weib: FRAU.has(look) ? 1 : 0, outfit: vorgabe(look), schlaeger: leih(look), kg: Math.round(77 * (178 / 182) ** 3 * b * b) };
}
/** Körperbau: Das Gewicht folgt aus Größe und Umfang, also rechnen wir den Umfang aus beidem zurück */
export function koerper(cm, kg) { return { cm, kg, groesse: cm / 100 }; }
const frau = (kopf, brille) => ({ kopf: kopf + '_w', lippen: 1, extra: brille ? [brille] : [], stoppeln: 0 });
/** look-Zahl → Angaben für Figur.kleide */
export function figur(look) {
  look = pruefe(look); if (look < 100) return FRAU.has(look) ? { ...LOOKS[look], ...frau(LOOKS[look].kopf) } : LOOKS[look]; const o = entpacke(look), b = BRILLE[o.brille][0];
  return { haut: HAUT[o.haut], haar: HAAR[o.haar], frisur: FRISUR[o.frisur][0], bart: BART[o.bart][0], kopf: GESICHT[o.gesicht][0], extra: b ? [b] : [], ...(o.weib ? frau(GESICHT[o.gesicht][0], b) : {}), ...koerper(o.cm, o.kg, o.weib) };
}
/** Brillen als eigene Teile am Kopf, gebaut in Ruhelage (Augen auf y 1.535, Gesicht zeigt nach +z) */
export function brillen() {
  const bau = (glas) => {
    const p = [], n = [], i = []; const rohr = (L, r, zu) => { const N = L.length, K = 6, o = p.length / 3; for (let a = 0; a < N; a++) { const A = L[zu ? (a + N - 1) % N : Math.max(0, a - 1)], Z = L[zu ? (a + 1) % N : Math.min(N - 1, a + 1)]; let t = [0, 1, 2].map((k) => Z[k] - A[k]); const l = Math.hypot(...t); t = t.map((x) => x / l); let u = Math.abs(t[1]) < 0.9 ? [t[2], 0, -t[0]] : [1, 0, 0]; if (zu) u = [0, 0, 1]; const lu = Math.hypot(...u); u = u.map((x) => x / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; for (let k = 0; k < K; k++) { const c = Math.cos(k / K * 6.2832), s = Math.sin(k / K * 6.2832); for (let j = 0; j < 3; j++) { const q = u[j] * c + w[j] * s; p.push(L[a][j] + q * r); n.push(q); } } } for (let a = 0; a < (zu ? N : N - 1); a++) for (let k = 0; k < K; k++) { const a0 = o + a * K + k, a1 = o + a * K + (k + 1) % K, b0 = o + ((a + 1) % N) * K + k, b1 = o + ((a + 1) % N) * K + (k + 1) % K; i.push(a0, b0, a1, a1, b0, b1, a0, a1, b0, a1, b1, b0); } };
    if (glas === null) { for (const s of [-1, 1]) rohr([[s * 0.046, 1.5505, 0.1265], [s * 0.055, 1.5485, 0.1235], [s * 0.064, 1.5465, 0.1165], [s * 0.0725, 1.5525, 0.1105]], 0.0021, false); const N = p.length / 3; return { p, n, i, ao: Array(N).fill(1), w: Array(N).fill(1), knochen: 'head', stoff: 7 }; }
    const X = 0.0378, Y = glas ? 1.532 : 1.534, RX = glas ? 0.032 : 0.0285, RY = glas ? 0.0235 : 0.0225, r = glas ? 0.0034 : 0.0032, zv = (x) => 0.1415 - 2.0 * x * x; const rand = (s) => Array.from({ length: 20 }, (_, k) => { const w = k / 20 * 6.2832, c = Math.cos(w), q = Math.sin(w), f = (v) => Math.sign(v) * Math.abs(v) ** 0.72; const x = s * X + f(c) * RX, y = Y + f(q) * RY; return [x, y, zv(x)]; });
    for (const s of [-1, 1]) { const R = rand(s); rohr(R, r, true); const a = s * (X + RX); rohr([[a, Y + 0.008, zv(a)], [s * 0.079, Y + 0.009, 0.120], [s * 0.093, Y + 0.010, 0.095], [s * 0.1005, Y + 0.012, 0.066], [s * 0.1045, Y + 0.014, 0.036], [s * 0.1060, Y + 0.016, 0.006]], r * 0.95, false); if (glas) { const o = p.length / 3; p.push(s * X, Y, zv(X) + 0.004); n.push(0, 0, 1); for (const q of R) { p.push(...q); const nx = (q[0] - s * X) * 9, ny = (q[1] - Y) * 9, l = Math.hypot(nx, ny, 1); n.push(nx / l, ny / l, 1 / l); } for (let k = 0; k < 20; k++) i.push(o, o + 1 + k, o + 1 + (k + 1) % 20); } }
    rohr([[-(X - RX) - 0.002, Y + 0.007, zv(0.005)], [-0.003, Y + 0.0105, 0.1440], [0.003, Y + 0.0105, 0.1440], [X - RX + 0.002, Y + 0.007, zv(0.005)]], r, false); const N = p.length / 3; return { p, n, i, ao: Array(N).fill(1), w: Array(N).fill(1), knochen: 'head', stoff: 19 };
  };
  return { brille: bau(false), sonnenbrille: bau(true) };
}
