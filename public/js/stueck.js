// Musik für Menü und Spiel: ein aufgenommener Titel („Sport Sports Rock Music“, LNPlusMusic), der nie zweimal gleich abläuft.
// Die Aufnahme liegt exakt im Raster (98 BPM) und wiederholt Teile fast unverändert. An diesen Stellen springt die Wiedergabe mit 30 ms Überblendung an eine gleich klingende,
// mal zurück, mal nach vorn. So gibt es keinen Schleifenpunkt, den man wiedererkennt. Zeiten in Sekunden der Originalaufnahme.
const AB = 1.6, UE = 0.030, R = Math.random;
/** [Stelle, muss, [[Ziel, Gewicht]…]] – Ziel null = einfach weiterspielen */
export const SPRUENGE = [
  [12.089, false, [[null, 6], [65.966, 4]]],
  [26.526, false, [[null, 6], [80.403, 2], [90.200, 2]]],
  [54.399, false, [[null, 7], [44.603, 3]]],
  [65.966, false, [[null, 5], [12.089, 5]]],
  [80.420, false, [[null, 8], [100.012 - 73.4694, 2]]],
  [90.228, false, [[null, 7], [70.636, 3]]],
  [100.012, true, [[26.5426, 4], [80.420, 3], [100.012 - 83.2653, 3]]],
];
/** Nächste Entscheidung: gibt [Zeitpunkt, Ziel|null] zurück. war = zuletzt gewählte Ziele, damit sich nichts sofort wiederholt */
export function naechster(pos, war = [], r = R) { for (const [t, , Z] of SPRUENGE) if (t > pos + 0.02) { const L = Z.map(([z, g]) => [z, z != null && war.includes(z) ? g * 0.15 : g]), sum = L.reduce((s, q) => s + q[1], 0); let x = r() * sum; for (const [z, g] of L) if ((x -= g) < 0) return [t, z]; return [t, L.at(-1)[0]]; } return [SPRUENGE.at(-1)[0], 26.5426]; }
export function baueStueck({ ctx, out, url, laut }) {
  const g = ctx.createGain(); g.gain.value = 0; g.connect(out); let buf = null, laedt = null, soll = false, akt = null, pos = AB, plan = null, war = [], aus = 0;
  const lade = () => (laedt ||= fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((ab) => new Promise((ok, no) => { let c; try { c = new (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)(2, 1, 32000); } catch { c = ctx; } const p = c.decodeAudioData(ab, ok, no); p?.then?.(ok, no); })).then((b) => { buf = b; }).catch(() => { setTimeout(() => { laedt = null; }, 20000); }));
  const spiele = (wann, ab, ein) => { const s = ctx.createBufferSource(), h = ctx.createGain(); s.buffer = buf; s.connect(h); h.connect(g); h.gain.setValueAtTime(ein ? 0 : 1, wann); if (ein) h.gain.linearRampToValueAtTime(1, wann + UE); s.start(wann, Math.max(0, ab - AB)); s.onended = () => { try { h.disconnect(); } catch { /* egal */ } }; return { s, h, t0: wann, p0: ab }; };
  const wo = (t) => akt.p0 + (t - akt.t0);
  return {
    lauf: false, grundton: 57, bereit() {}, /** schon vor dem ersten Ton laden und entpacken */ vorladen: () => lade(), /** zum Prüfen */ get stand() { return akt ? { pos: wo(ctx.currentTime), plan, war } : null; },
    setze(w) { soll = w.zustand !== 'aus'; /* läuft überall durch, auch im Spiel */ },
    takt() {
      const t = ctx.currentTime, an = soll && laut() > 0; if (an && !buf) { lade(); return; }
      if (an && !akt) { akt = spiele(t + 0.01, pos, false); plan = naechster(pos, war); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(1, t, 0.03); /* sofort da, keine lange Einblendung */ aus = 0; }
      else if (an && aus) { aus = 0; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(1, t, 0.5); }
      else if (!an && akt && !aus) { aus = t + 2.4; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.45); }
      if (!akt) return; if (aus && t > aus) { pos = wo(t); try { akt.s.stop(); } catch { /* schon aus */ } akt = null; if (pos > 98 || pos < AB) pos = 26.5426; return; }
      const wann = akt.t0 + plan[0] - akt.p0; if (wann - t < 0.9) { const [p, z] = plan; if (z != null) { const a = Math.max(t, wann - UE / 2), alt = akt; alt.h.gain.setValueAtTime(1, a); alt.h.gain.linearRampToValueAtTime(0, a + UE); alt.s.stop(a + UE + 0.01); akt = spiele(a, z - (wann - a), true); war = [z, ...war].slice(0, 2); plan = naechster(z, war); } else plan = naechster(p, war); }
    },
  };
}
