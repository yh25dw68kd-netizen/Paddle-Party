// Kleine Helfer: Klemmen, Mischen, Zufall mit Startwert, Winkel
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wink = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function zufall(seed = 1) {
  let s = typeof seed === 'string' ? [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0 : seed >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.von = (a, b) => a + (b - a) * r(); r.ganz = (a, b) => Math.floor(r.von(a, b + 1)); r.aus = (l) => l[Math.floor(r() * l.length)]; r.ja = (p) => r() < p;
  r.g = () => { let u = 0; for (let i = 0; i < 4; i++) u += r(); return (u - 2) * 1.73; }; // angenähert normalverteilt
  return r;
}
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const makeRng = (seed) => { const r = zufall(seed); return Object.assign(r, { int: r.ganz, range: r.von, pick: r.aus, chance: r.ja }); };
export const smooth = ss;
export const mische = (l, r = Math.random) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Feder: gibt [wert, tempo] zurück, zeta < 1 schwingt über */
export function feder(o, ziel, hz, zeta, dt) { const w = hz * 6.2832, n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n; for (let i = 0; i < n; i++) { o.t = (o.t || 0) + (w * w * (ziel - (o.w ?? ziel)) - 2 * zeta * w * (o.t || 0)) * d; o.w = (o.w ?? ziel) + o.t * d; } return o.w; }
export const kurve = { raus: (t) => 1 - (1 - t) ** 3, rein: (t) => t * t * t, hopp: (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, weich: (t) => t * t * (3 - 2 * t) };
