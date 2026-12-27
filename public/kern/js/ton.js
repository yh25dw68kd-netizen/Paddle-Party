// Ton der Spielefamilie: Busse, Stimmen mit Raum, Schleifen, Musik (musik.js). Klangbögen: assets/snd/*.mp3 + Tabelle.
// Alles still, bis start() nach der ersten Eingabe lief. Fehlende Dateien geben Ersatzklänge, nie Fehler.
import { SPRITES } from './bogen.js';
import { createMusik } from './musik.js';
import { clamp, lerp } from './util.js';
const rnd = (a, b) => a + Math.random() * (b - a), db = (x) => 10 ** (x / 20);
// v Lautstärke, n höchstens gleichzeitig, g Mindestabstand s, r Tonhöhenstreuung, R Reichweite, b Bus, w Hall, p Wichtigkeit, duck Musik kurz leiser
export const K = (v, o = {}) => ({ v, n: 4, g: 0.03, r: 0.04, R: 1, b: 'fx', w: 0.08, p: 3, duck: 0, ...o });
export const UI = (v, o = {}) => K(v, { b: 'ui', r: 0.008, w: 0, n: 3, p: 8, g: 0.03, ...o });
/** Klänge, die jedes Spiel hat (aus Karacho) */
export const META = {
  ui_bewegen: UI(0.34, { r: 0.015 }), ui_waehlen: UI(0.5), ui_zurueck: UI(0.45), ui_beitritt: UI(0.6), ui_bereit: UI(0.65), ui_start: UI(0.7), ui_reiter: UI(0.42),
  countdown: UI(0.85, { r: 0 }), los: UI(0.9, { r: 0, duck: 0.6 }), tick: UI(0.6, { r: 0 }), ziel: UI(0.85, { r: 0, duck: 0.6 }), runde: UI(0.7, { r: 0 }), schluss: UI(0.8, { r: 0 }),
  tor: UI(1.0, { r: 0, w: 0.1 }), tor_letztes: UI(0.85, { r: 0 }), punkt: UI(1.1, { r: 0 }), minus: UI(0.45), fahne_nehmen: UI(0.7, { r: 0 }), fahne_klau: UI(0.75, { r: 0 }), fahne_weg: UI(0.6), fuehrung: UI(0.55), sieg_kurz: UI(0.8, { r: 0 }), karacho_voll: UI(0.55, { r: 0 }),
  blech1: K(0.5, { r: 0.1 }), blech2: K(0.65, { r: 0.09 }), blech3: K(0.85, { r: 0.08, w: 0.12 }), blech4: K(0.95, { r: 0.06, w: 0.18, p: 5 }), blech5: K(1.05, { r: 0.05, w: 0.25, p: 7, duck: 0.35, n: 2, R: 1.5 }),
  scheppern: K(0.4, { r: 0.12 }), schramme: K(0.4, { r: 0.12, g: 0.15 }), teil_ab: K(0.75, { r: 0.07, w: 0.15 }), glas: K(0.55, { r: 0.07 }), totalschaden: K(1.1, { r: 0.03, w: 0.3, p: 8, duck: 0.25, n: 2, R: 1.8 }),
  holz: K(0.75, { r: 0.1, w: 0.12 }), baum: K(0.95, { r: 0.07, w: 0.18, p: 5 }), stein: K(0.85, { r: 0.08, w: 0.15, p: 5 }), heu: K(0.7, { r: 0.1 }), kegel: K(0.8, { r: 0.12 }), schild: K(0.6, { r: 0.1, w: 0.12 }), schnee: K(0.7, { r: 0.1 }), stoff: K(0.55, { r: 0.12 }),
  landung1: K(0.7, { r: 0.09, g: 0.1 }), landung2: K(1, { r: 0.07, g: 0.1 }), landung3: K(1.2, { r: 0.05, g: 0.1, p: 5 }), feder: K(0.35, { r: 0.12, g: 0.12 }), platsch1: K(0.6, { r: 0.09 }), platsch2: K(0.85, { r: 0.07, w: 0.12 }), platsch3: K(1, { r: 0.05, w: 0.18, p: 5 }),
  wusch: K(0.5, { r: 0.1, g: 0.05 }), rempler: K(0.6, { r: 0.08 }), werkeln: K(0.4, { r: 0.1 }), repariert: K(0.65, { r: 0.02 }), aufstellen: K(0.7, { r: 0.04 }), auspuff: K(0.5, { r: 0.12 }),
  jubel: K(0.6, { r: 0.05, n: 2, g: 0.6, w: 0.2, b: 'pub', R: 2 }), jubel_gross: K(0.8, { r: 0.02, n: 1, g: 2, w: 0.2, b: 'pub', R: 3, p: 6 }), oha: K(0.55, { r: 0.05, n: 1, g: 1.2, w: 0.2, b: 'pub', R: 2 }), troete: K(0.38, { r: 0.05, b: 'pub', R: 2 }), kuhglocke: K(0.4, { r: 0.05, b: 'pub', R: 2 }), klatschen: K(0.5, { r: 0.04, n: 2, g: 0.5, w: 0.2, b: 'pub', R: 2 }), konfetti: K(0.6, { r: 0.08 }),
};
const STUFEN = { blech: 5, landung: 3, platsch: 3 };
const TONAL = new Set(['tor', 'tor_letztes', 'punkt', 'fahne_nehmen', 'fahne_klau', 'fuehrung', 'ziel', 'sieg_kurz', 'karacho_voll', 'ui_beitritt', 'ui_bereit', 'ui_waehlen', 'ui_reiter', 'ui_bewegen', 'ui_zurueck', 'ui_start', 'runde', 'countdown', 'los', 'schluss']);
const MAXV = 44;

/** o: { lieder:{lobby,spiel,…}, takte?, bogen?: {datei, tabelle}, klaenge?: {id: K(…)} } — bogen.tabelle hat die Form von SPRITES.fx */
export function createTon(o = {}) {
  let ctx = null, G = null, mus = null, tot = false, geladen = null, still = false, fertig = false; const BANK = new Map(), stimmen = new Set(), letzt = new Map(), letztT = new Map(), warn = new Set(), schl = new Map();
  const vol = { musik: 0.7, effekte: 0.9 }, wunsch = { zustand: 'aus', int: 0, karte: 'spiel', seed: 1 }; const ohr = { x: 0, y: 0, z: 0, rx: 1, rz: 0, weit: 14 };
  Object.assign(STUFEN, o.stufen || {}); const T = { ...META, ...(o.klaenge || {}) }, BOGEN = { fx: { ...SPRITES.fx, url: new URL('../assets/snd/fx.mp3', import.meta.url).href }, instr: { ...SPRITES.instr, url: new URL('../assets/snd/instr.mp3', import.meta.url).href } };
  if (o.bogen) BOGEN.spiel = { ...o.bogen.tabelle, url: o.bogen.datei }; if (o.stimmen) BOGEN.stimmen = { ...o.stimmen.tabelle, url: o.stimmen.datei };
  const melde = (k, e) => { if (!warn.has(k)) { warn.add(k); console.warn('Ton', k, e?.message || e || ''); } };
  const roh = {}; for (const f in BOGEN) { roh[f] = fetch(BOGEN[f].url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { melde(f, e); return null; }); }
  const OAC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const dekodiere = (ab, sr) => { let c; try { c = new OAC(1, 1, sr); } catch { c = new OAC(1, 1, 44100); } return new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); p?.then?.(ok, no); }); };
  const versatz = (d, sr, sync) => { let m = 0, k = 0; for (let i = 0, n = Math.min(d.length, ((sync + 0.09) * sr) | 0); i < n; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; k = i; } } return m > 0.15 ? k / sr - sync : 0; };
  async function ladeBogen(f) {
    const e = BOGEN[f], ab = await roh[f]; if (!ab) return; let b; try { b = await dekodiere(ab, e.sr || 44100); } catch (x) { melde(f, x); return; }
    const sr = b.sampleRate, off = versatz(b.getChannelData(0), sr, e.sync), mk = new OAC(1, 1, sr);
    for (const id in e.items) BANK.set(id, e.items[id].map(([a, d, l]) => {
      const pre = l ? 0.02 : 0.002, i0 = Math.max(0, Math.round((a + off - pre) * sr)), n = Math.max(1, Math.min(b.length - i0, Math.round((d + pre + (l ? 0.03 : 0)) * sr))), nb = mk.createBuffer(b.numberOfChannels, n, sr);
      for (let c = 0; c < b.numberOfChannels; c++) nb.getChannelData(c).set(b.getChannelData(c).subarray(i0, i0 + n));
      if (l) { const p0 = Math.round(pre * sr), dn = Math.round(d * sr), F = Math.min(Math.round(0.01 * sr), n - p0 - dn); for (let c = 0; c < b.numberOfChannels; c++) { const x = nb.getChannelData(c); for (let k = 0; k < F; k++) { const w = k / F; x[p0 + k] = x[p0 + dn + k] * (1 - w) + x[p0 + k] * w; } } return { b: nb, a: p0 / sr, d: dn / sr, l: true }; }
      return { b: nb, a: pre, d, l: false };
    }));
  }
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  function hall(sek, tau, hell, pre, echos) {
    const sr = ctx.sampleRate, n = (sek * sr) | 0, ir = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0, y2 = 0, e = 0;
      for (let i = (pre * sr) | 0; i < n; i++) { const t = i / sr - pre, k = clamp(((hell * Math.exp(-t / (tau * 1.6)) + 300) / sr) * 6.28, 0.01, 0.95); y += (Math.random() * 2 - 1 - y) * k; y2 += (y - y2) * 0.02; const v = (y - y2) * Math.exp(-t / tau) * (1 - Math.exp(-t / 0.01)); d[i] = v; e += v * v; }
      for (const [t, g] of echos) { const at = (t * (c ? 1.08 : 0.94) * sr) | 0; let s = 0; for (let i = 0; i < 400 && at + i < n; i++) { s += ((Math.random() * 2 - 1) * Math.exp(-i / 90) - s) * 0.3; d[at + i] += s * g * Math.sqrt(e) * 0.14; } }
      const g = 1 / Math.sqrt(e + 1e-9); for (let i = 0; i < n; i++) d[i] *= g; }
    return ir;
  }
  function baue() {
    const komp = (th, kn, ra, at, re) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.knee.value = kn; c.ratio.value = ra; c.attack.value = at; c.release.value = re; return c; };
    const lim = komp(-6, 3, 18, 0.002, 0.12); G = {}; G.master = gain(1, lim); lim.connect(gain(0.6 * (o.laut || 1), ctx.destination)); G.eff = gain(1, G.master); const kleb = komp(-11, 8, 2.5, 0.008, 0.14); kleb.connect(gain(0.85, G.eff));
    G.fx = gain(2.5, kleb); G.pub = gain(1.2, kleb); G.umg = gain(1, G.eff); G.uiV = gain(1, G.master); G.ui = gain(1.25, G.uiV);
    G.send = gain(1); const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = hall(1.7, 0.36, 3600, 0.02, [[0.09, 0.6], [0.17, 0.5], [0.29, 0.35]]); G.send.connect(conv); conv.connect(gain(0.45, kleb));
    G.musV = gain(1, G.master); G.duck = gain(1, G.musV); G.lp = ctx.createBiquadFilter(); G.lp.type = 'lowpass'; G.lp.frequency.value = 20000; G.lp.Q.value = 0.3; G.lp.connect(G.duck); regler();
    if (o.stueck) try { mus = o.stueck({ ctx, out: G.lp, laut: () => vol.musik }); mus.setze(wunsch); } catch (e) { melde('Musik', e); } else if (o.lieder) try { mus = createMusik({ ctx, out: G.lp, BANK, hall, LIEDER: o.lieder, takte: o.takte }); mus.setze(wunsch); } catch (e) { melde('Musik', e); }
  }
  let nah = 1; /* Musik im Verhältnis zur eingestellten Lautstärke, z. B. leiser während des Spielens */
  function regler(weich = 0.03) { if (!G) return; const t = ctx.currentTime; G.eff.gain.setTargetAtTime(vol.effekte ** 1.6 * (wunsch.zustand === 'lobby' ? 0.32 : 1), t, 0.12); G.uiV.gain.setTargetAtTime(vol.effekte ** 1.6, t, 0.03); G.musV.gain.setTargetAtTime((vol.musik * nah) ** 1.6, t, weich); }
  const laeuft = () => ctx && !tot && ctx.state === 'running';
  const S = { g: 1, pan: 0 };
  function raum(x, y, z, R) { S.g = 1; S.pan = 0; if (x == null || !(x === x)) return S; const dx = x - ohr.x, dz = (z ?? ohr.z) - ohr.z, d = Math.hypot(dx, ((y ?? ohr.y) - ohr.y) * 0.8, dz), q = Math.max(0, d - ohr.weit) / (ohr.weit * 2 * R); S.g = 1 / (1 + q ** 1.7); S.pan = clamp((dx * ohr.rx + dz * ohr.rz) / Math.max(ohr.weit * 0.7, d) * 0.75, -0.9, 0.9); return S; }
  function weg(v) { if (v.tot) return; v.tot = true; stimmen.delete(v); const t = ctx.currentTime; try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.01); v.s.stop(t + 0.06); } catch { /* schon aus */ } }
  function waehle(id) { const v = BANK.get(id); if (!v?.length) return null; if (v.length === 1) return v[0]; const h = letzt.get(id) || -1; let i, n = 0; do i = (Math.random() * v.length) | 0; while (i === h && ++n < 9); letzt.set(id, i); return v[i]; }
  function ersatz(id, m) { const sr = 44100, ton = m.b === 'ui', n = (sr * (ton ? 0.16 : 0.28)) | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (ton) d[i] = Math.sin(6.283 * 440 * t) * 0.35 * Math.exp(-t * 18); else { y += (Math.random() * 2 - 1 - y) * 0.18; d[i] = (y * 1.2 + Math.sin(440 * t) * 0.4) * Math.exp(-t * 16); } } return { b, a: 0, d: n / sr }; }
  function start(id, m, q) {
    let v = waehle(id); if (!v) { if (fertig) melde('fehlt: ' + id); v = ersatz(id, m); } const t = ctx.currentTime, sp = raum(q.x, q.y, q.z, m.R); const vv = m.v * (q.vol ?? 1) * sp.g * db(rnd(-1.5, 0.7)); if (!(vv > 0.012)) return null;
    if (!q.delay) { if (t - (letztT.get(id) ?? -9) < m.g) return null; letztT.set(id, t); }
    let n = 0, alt = null, lo = null; for (const w of stimmen) { if (w.id === id) { n++; if (!alt || w.vol < alt.vol) alt = w; } if (!lo || w.m.p < lo.m.p || (w.m.p === lo.m.p && w.t < lo.t)) lo = w; }
    if (n >= m.n) { if (alt.vol > vv * 1.4) return null; weg(alt); } if (stimmen.size >= MAXV) { if (lo.m.p > m.p) return null; weg(lo); }
    const s = ctx.createBufferSource(); s.buffer = v.b; s.playbackRate.value = clamp((q.pitch ?? 1) * (1 + (Math.random() + Math.random() - 1) * m.r), 0.25, 4); const g = ctx.createGain(); g.gain.value = vv; let k = s; const fern = 1 - sp.g;
    if (fern > 0.3 && m.b !== 'ui') { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 15000 * (1 - fern) + 700; k.connect(f); k = f; } k.connect(g); k = g; const pan = q.pan ?? sp.pan; if (pan && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = clamp(pan, -1, 1); g.connect(pn); k = pn; }
    k.connect(G[m.b] || G.fx); if (m.w > 0.02) k.connect(gain(m.w * (1 + fern), G.send)); const at = t + Math.max(0, q.delay || 0); s.start(at, v.a, v.d); const rec = { id, m, s, g, vol: vv, t: at, tot: false }; stimmen.add(rec); s.onended = () => { rec.tot = true; stimmen.delete(rec); try { g.disconnect(); k.disconnect(); } catch { /* egal */ } }; return rec;
  }
  const api = {
    BANK, /** berechnete Klänge ablegen */ lege(name, L, sr) { if (!ctx) return; BANK.set(name, L.map((d) => { const b = ctx.createBuffer(1, d.length, sr); b.copyToChannel(d, 0); return { b, a: 0, d: d.length / sr, l: false }; })); }, get an() { return !!ctx && !tot; }, get geladen() { return BANK.size > 0; },
    /** nach einer Eingabe aufrufen (mehrfach erlaubt) */
    start() { if (tot) return; try { if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; ctx = globalThis.TONFRUEH || (A && new A({ latencyHint: 'interactive' })); /* TONFRUEH: schon bei einer Berührung während des Ladens angelegt (index.html) */ if (!ctx) { tot = true; return; } globalThis.TONDA = true; baue(); o.beiStart?.(api); geladen = Promise.all(Object.keys(BOGEN).map((f) => ladeBogen(f).catch((e) => melde(f, e)))).then(() => { fertig = true; mus?.bereit(); }); setInterval(() => { if (laeuft() && !still) try { mus?.takt(); } catch (e) { melde('Takt', e); } }, 60); ctx.addEventListener?.('statechange', () => { if (laeuft() && !still) try { mus?.takt(); } catch (e) { melde('Takt', e); } }); } if (ctx.state !== 'running' && !document.hidden) ctx.resume?.()?.catch?.(() => {}); } catch (e) { melde('aus', e); tot = true; } },
    /** Ton darf gerade spielen */ get frei() { return !!laeuft(); }, /** beim Laden aufrufen: alles vorbereiten, damit nach der ersten Berührung sofort Musik da ist */ vorab() { api.start(); return Promise.resolve(mus?.vorladen?.()).catch(() => {}); },
    pegel(musik, effekte) { vol.musik = clamp(musik); vol.effekte = clamp(effekte); regler(); },
    /** Klang. q: {x,y,z Weltort, staerke 0..1, pitch, vol, pan, delay s}. 'blech' 'landung' 'platsch' wählen ihre Stufe nach staerke */
    fx(id, q = {}) { try { if (!laeuft()) return null; const st = clamp(q.staerke ?? 0.5); if (STUFEN[id]) { const n = STUFEN[id], i = clamp(Math.ceil(st * n + rnd(-0.25, 0.25)), 1, n); id += i; q = { ...q, vol: (q.vol ?? 1) * lerp(0.7, 1.05, clamp(st * n - i + 1)) }; } else if (q.staerke != null) q = { ...q, vol: (q.vol ?? 1) * lerp(0.4, 1.1, st), pitch: (q.pitch ?? 1) * (T[id]?.b === 'ui' ? 1 : lerp(1.12, 0.94, st)) }; if (TONAL.has(id) && mus?.lauf) { const h = ((mus.grundton - 57 + 6) % 12 + 12) % 12 - 6; if (h) q = { ...q, pitch: (q.pitch ?? 1) * 2 ** (h / 12) }; } const m = T[id] || K(0.6), r = start(id, m, q); if (r && m.duck && r.vol > 0.3) api.leiser(m.duck, 0.45); return r; } catch (e) { melde('fx ' + id, e); return null; } },
    leiser(tief = 0.5, zurueck = 0.5) { if (!laeuft()) return; const t = ctx.currentTime, g = G.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(tief, t, 0.015); g.setTargetAtTime(1, t + 0.08, zurueck); },
    /** Dauerklang: jedes Bild mit Wunschlautstärke rufen; name = eigener Schlüssel, id = Klang mit Schleife */
    schleife(name, id, w, rate = 1, pan = 0, bus = 'umg') { if (!laeuft()) return; let l = schl.get(name); const t = ctx.currentTime; if (!l) { if (w < 0.004) return; const v = waehle(id); if (!v) return; const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = v.b; s.loop = true; s.loopStart = v.a; s.loopEnd = v.a + v.d; g.gain.value = 0; s.connect(g); g.connect(p); p.connect(G[bus] || G.umg); s.start(t, v.a + Math.random() * v.d * 0.98); l = { s, g, p, still: 0 }; schl.set(name, l); } l.g.gain.setTargetAtTime(w, t, 0.05); l.s.playbackRate.setTargetAtTime(clamp(rate, 0.2, 3.5), t, 0.04); l.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.08); if (w < 0.004) { if (++l.still > 40) { try { l.s.stop(); l.p.disconnect(); } catch { /* egal */ } schl.delete(name); } } else l.still = 0; },
    schleifenAus() { for (const l of schl.values()) try { l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); l.s.stop(ctx.currentTime + 0.5); } catch { /* egal */ } schl.clear(); },
    /** zustand: 'aus' 'lobby' 'intro' 'rennen'(= im Spiel) 'letzte10'(= Finale, schneller) 'sieg' 'niederlage'. int 0..1 Spannung */
    musik(zustand, int = wunsch.int, karte = wunsch.karte) { if (zustand !== wunsch.zustand && zustand === 'intro') wunsch.seed = (Math.random() * 1e6) | 0; wunsch.zustand = zustand; wunsch.int = int; wunsch.karte = karte; mus?.setze(wunsch); if (laeuft() && !still) try { mus?.takt(); } catch (e) { melde('Takt', e); } regler(0.5); }, /** Musik weich lauter oder leiser: k 0..1 der eingestellten Lautstärke */ musikNah(k) { if (k === nah) return; nah = k; regler(k < 1 ? 0.5 : 0.9); },
    spannung(v) { wunsch.int = clamp(v); mus?.setze(wunsch); }, get zustand() { return wunsch.zustand; },
    dumpf(an) { if (G) G.lp.frequency.setTargetAtTime(an ? 650 : 20000, ctx.currentTime, 0.15); },
    hoerer(cam, ziel, weit = 14) { ohr.x = ziel.x; ohr.y = ziel.y; ohr.z = ziel.z; ohr.weit = weit; const e = cam.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1; ohr.rx = e[0] / l; ohr.rz = e[2] / l; },
    ruhe(an) { still = an; },
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ctx || tot) return; try { document.hidden ? ctx.suspend?.() : ctx.resume?.(); } catch { /* egal */ } });
  return api;
}
