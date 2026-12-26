// Aussehen einer Figur. Alles steckt in einer einzigen Zahl ("look"), damit es ohne Umbau durch Lobby, Rangliste und Speicher wandert.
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
const FRAU = new Set([1, 4, 7, 10]);
export const CM = [150, 205], KG = [45, 130];
// Feste Plätze je Merkmal, damit neue Frisuren oder Bärte gespeicherte Figuren nicht verändern
const FELD = [['haut', 8], ['haar', 10], ['frisur', 20], ['bart', 12], ['brille', 3], ['gesicht', 3], ['cm', 56, 150], ['kg', 86, 45], ['weib', 2]], AB = 400000000;
/** erste Fassung (26. Dezember 2026): andere Reihenfolge, weniger Bärte. Wird beim Lesen übersetzt */
const FELD1 = [['haut', 8], ['haar', 8], ['frisur', 14], ['bart', 4], ['brille', 3], ['gesicht', 3], ['cm', 56, 150], ['kg', 86, 45], ['weib', 2]], F1 = [null, 'h_kurz', 'h_flat', 'h_seite', 'h_wirr', 'h_wirr2', 'h_locken', 'h_lang', 'h_zopf', 'h_flecht', 'h_dutt', 'h_iro', 'h_straehnen', 'h_kranz'], B1 = [null, 'b_schnauz', 'b_ziege', 'b_voll'];
const menge = (F) => F.reduce((p, f) => p * f[1], 1), MAX1 = 100 + menge(FELD1) - 1; export const MAX = AB + menge(FELD) - 1;
const finde = (L, n) => Math.max(0, L.findIndex((e) => e[0] === (n ?? null)));
const zahl = (v) => (typeof v === 'number' && isFinite(v) ? Math.trunc(v) : 0);
/** gültige look-Zahl oder 0 */
export const pruefe = (v) => { v = zahl(v); return v < 0 || v > MAX || (v > 11 && v < 100) || (v > MAX1 && v < AB) ? 0 : v; };
export const packe = (o) => { let n = 0, k = 1; for (const [f, m, ab = 0] of FELD) { n += Math.min(m - 1, Math.max(0, zahl(o[f]) - ab)) * k; k *= m; } return n + AB; };
/** look-Zahl → Bauteile. Fertige Gesichter werden in die nächstliegende eigene Figur übersetzt */
export function entpacke(look) {
  look = pruefe(look); const o = {}; if (look >= 100) { const alt = look < AB; let n = look - (alt ? 100 : AB); for (const [f, m, ab = 0] of alt ? FELD1 : FELD) { o[f] = n % m + ab; n = Math.floor(n / m); } if (alt) { o.frisur = finde(FRISUR, F1[o.frisur]); o.bart = finde(BART, B1[o.bart]); } o.haut = Math.min(o.haut, HAUT.length - 1); o.haar = Math.min(o.haar, HAAR.length - 1); o.frisur = Math.min(o.frisur, FRISUR.length - 1); o.bart = Math.min(o.bart, BART.length - 1); return o; }
  const L = LOOKS[look], b = L.breite || 1; return { haut: Math.min(7, L.haut + 1), haar: typeof L.haar === 'string' ? 7 : [0, 1, 2, 3, 5, 6][L.haar], frisur: finde(FRISUR, L.frisur), bart: finde(BART, L.bart), brille: 0, gesicht: finde(GESICHT, L.kopf), cm: 178, weib: FRAU.has(look) ? 1 : 0, kg: Math.round(77 * (178 / 182) ** 3 * b * b) };
}
/** Körperbau: Das Gewicht folgt aus Größe und Umfang, also rechnen wir den Umfang aus beidem zurück */
export function koerper(cm, kg, weib = 0) { const h = cm / 182, g = Math.min(1.42, Math.max(0.78, Math.sqrt(kg / 77 / (h * h * h)))), dick = Math.max(0, g - 1.04); return { groesse: cm / 100, breite: g, bauch: 1 + Math.min(0.3, dick * 0.75), schulter: 1 - dick * 0.12, kopfG: 0.93 * (1 + (1 - h) * 0.55), beinG: Math.min(1.24, Math.max(0.86, g)), ...(weib ? { schulter: 0.90 - dick * 0.12, huefte: 1.07, bauch: 0.93 + Math.min(0.32, dick * 0.8), handG: 0.93, fussG: 0.94, armG: Math.min(1.28, Math.max(0.84, 0.86 + (g - 1) * 1.1)) } : {}) }; }
const frau = (kopf, brille) => ({ kopf: kopf + '_w', trikot: 'trikot_w', lippen: 1, extra: brille ? [brille] : [], stoppeln: 0 });
const weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, glocke = (x, m, s) => Math.exp(-((x - m) / s) * ((x - m) / s));
/** weibliche Kopfform: schmaleres Kinn, feinere Nase und Brauen. Weibliches Trikot: Taille, leichte Brust */
/** Augenfläche: glatt nach vorn, damit das gezeichnete Auge sauber im Licht liegt */
const auge = (x, y, z) => { const n = [x * 5, (y - 1.535) * 5, 1], l = Math.hypot(...n); return [x, y, z, ...n.map((v) => v / l), 0.97]; };
const lid = (x, y, z, stoff) => stoff === 7 || stoff === 12 || (stoff === 0 && z > 0.092 && Math.hypot(Math.abs(x) - 0.037, (y - 1.535) * 1.05) < 0.032);
const kopfW = (x, y, z, stoff) => { if (lid(x, y, z, stoff)) return auge(x, y, z); if (stoff === 1) { const t = Math.abs(x) - 0.04; return [x * 1.0, 1.5735 + (y - 1.5745) * 0.34 - t * t * 2.2, z - 0.0018]; } const kinn = weich(1.50, 1.39, y) * weich(1.355, 1.385, y); let X = x * (1 - 0.09 * kinn), Z = z; const nase = glocke(y, 1.512, 0.026) * glocke(x, 0, 0.026) * weich(0.118, 0.135, z); Z -= nase * 0.013; X *= 1 - 0.22 * nase; const mund = glocke(y, 1.459, 0.010) * glocke(x, 0, 0.022) * weich(0.07, 0.10, z); Z += mund * 0.004; return [X, y + kinn * 0.004, Z]; };
const trikotW = (x, y, z) => { const ax = Math.abs(x), rumpf = weich(0.20, 0.165, ax), taille = glocke(y, 1.06, 0.075) * rumpf; let X = x * (1 - 0.13 * taille), Z = z * (1 - 0.10 * taille); Z += 0.030 * glocke(y, 1.195, 0.052) * glocke(ax, 0.066, 0.052) * weich(0.02, 0.08, z); return [X, y, Z]; };
/** männliche Köpfe: feinere Brauen und Nase als das grobe Ausgangsnetz */
const kopfM = (x, y, z, stoff) => { if (lid(x, y, z, stoff)) return auge(x, y, z); if (stoff === 1) return [x, 1.5715 + (y - 1.5745) * 0.52, z - 0.0016]; const nase = glocke(y, 1.512, 0.028) * glocke(x, 0, 0.028) * weich(0.118, 0.135, z); return [x * (1 - 0.14 * nase), y, z - nase * 0.006]; };
/** breiter Kopf: nur Gesicht und Kiefer breiter, der Schädel gleich, damit alle Frisuren sitzen */
const schaedel = (f) => (x, y, z, st) => { const a = f(x, y, z, st); a[0] *= 1 - 0.072 * weich(1.50, 1.57, y); return a; };
export const FORMEN = { kn_m1_w: ['kn_m1', kopfW], kn_m2_w: ['kn_m2', schaedel(kopfW)], kn_alt_w: ['kn_alt', kopfW], trikot_w: ['trikot', trikotW], /* zuletzt, weil die Frauenköpfe vom Ausgangsnetz kommen */ kn_m1: ['kn_m1', kopfM], kn_m2: ['kn_m2', schaedel(kopfM)], kn_alt: ['kn_alt', kopfM] };
/** look-Zahl → Angaben für Figur.kleide */
export function figur(look) {
  look = pruefe(look); if (look < 100) return FRAU.has(look) ? { ...LOOKS[look], ...frau(LOOKS[look].kopf), schulter: 0.90, huefte: 1.07, bauch: 0.93, handG: 0.93, fussG: 0.94 } : LOOKS[look]; const o = entpacke(look), b = BRILLE[o.brille][0];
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
