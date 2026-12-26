// Online: wer ist da, Lobbys, gemeinsame Uhr und Spielabgleich. Alles läuft über die Anwesenheit (Presence) des Raums:
// jeder sendet nur seinen eigenen aktuellen Zustand, dadurch geht nichts verloren und auch Gäste dürfen mitmachen.
import { text, zahl } from './rang.js';
import { pruefe } from './aussehen.js';
const jetzt = () => performance.now(); const r3 = (v) => Math.round(v * 1e3) / 1e3;
export const code = () => String(10000 + ((Math.random() * 90000) | 0));

export class Netz {
  constructor() { this.raum = null; this.zustand = 'suche'; this.leute = new Map(); this.beiNeu = () => {}; this.beiEinladung = () => {}; this.gesehen = new Set(); this.selbst = {}; }
  async starte(raum) {
    if (!raum) { this.zustand = 'solo'; this.beiNeu(); return; } this.raum = raum; const tot = () => { this.zustand = 'solo'; this.leute.clear(); this.beiNeu(); };
    raum.onConnection((an) => { this.zustand = an ? 'online' : this.zustand === 'solo' ? 'solo' : 'suche'; this.beiNeu(); }, tot);
    raum.onPeers((c) => { this.leute.clear(); for (const p of c.peers) { const q = p.presence || {}, id = text(q.id, 200); if (!id || p.sameTab || id === this.selbst.id) continue; const alt = this.leute.get(id); const e = { id, peer: p.peer, name: text(q.n) || 'Spieler', look: pruefe(q.l), punkte: Math.round(zahl(q.p, 1000, 0, 9999)), st: text(q.st, 8) || 'frei', code: /^\d{5}$/.test(q.c) ? q.c : null, plaetze: text(q.cp, 5), modus: q.cm === 'einzel' ? 'einzel' : 'doppel', blatt: q.b }; if (!alt || e.code) this.leute.set(id, e); const E = q.ein; if (E && E.an === this.selbst.id && /^\d{5}$/.test(E.c)) { const k = id + E.c + E.t; if (!this.gesehen.has(k)) { this.gesehen.add(k); this.beiEinladung(e, E.c); } } } this.beiNeu(c); }, tot);
    this.raum.presence(this.selbst).catch(() => {});
  }
  /** eigene Angaben fürs Foyer */
  melde(o) { const neu = {}; let ist = false; for (const k in o) if (JSON.stringify(o[k]) !== JSON.stringify(this.selbst[k])) { neu[k] = o[k]; ist = true; } if (!ist) return; Object.assign(this.selbst, neu); if (this.raum) this.raum.presence(neu).catch(() => {}); }
  ladeEin(id, c) { this.melde({ ein: { an: id, c, t: Date.now() % 1e9 } }); }
  async betritt(c, ich, neu = false) { if (!this.raum) throw new Error('offline'); const R = await this.raum.join('p' + c); return new Lobby(this, R, c, ich, neu); }
}

/** Ein Spielraum mit bis zu vier Leuten. Der Gastgeber verteilt Plätze und startet; fällt er aus, übernimmt der Nächste */
export class Lobby {
  constructor(netz, R, c, ich, neu) {
    this.gruender = neu; this.istG = false;
    this.netz = netz; this.R = R; this.code = c; this.ich = ich; this.leute = []; this.beiNeu = () => {}; this.beiStart = () => {}; this.beiEreignis = () => {}; this.beiWechsel = () => {}; this.weg = false; this.da = false; this.t0 = jetzt(); this.L = null; this.nr = 0; this.spielNr = 0; this.uhr = { off: 0, rtt: 9999, L: [] }; this.seq = 0; this.ring = []; this.gelesen = new Map(); this.pong = {}; this.zeilen = new Map();
    this.sende({ id: ich.id, n: ich.name, l: ich.look, h: ich.li ? 1 : 0, p: ich.punkte, a: Math.round(Date.now() / 1000) }); R.onPeers((x) => this.peers(x), () => this.raus('weg')); this.takt = setInterval(() => this.puls(), 250);
  }
  sende(o) { if (!this.weg) this.R.presence(o).catch(() => {}); }
  raus(grund) { if (this.weg) return; this.weg = true; clearInterval(this.takt); this.R.leave?.().catch(() => {}); this.beiEnde?.(grund); }
  get gastgeber() { return !!this.host && this.host.sameTab; }
  peers(x) {
    const P = []; for (const p of x.peers) { const q = p.presence || {}, id = text(q.id, 200); if (!id) continue; P.push({ peer: p.peer, sameTab: p.sameTab, id, name: text(q.n) || 'Spieler', look: pruefe(q.l), li: !!q.h, punkte: Math.round(zahl(q.p, 1000, 0, 9999)), a: zahl(q.a), q }); } P.sort((a, b) => a.a - b.a || (a.peer < b.peer ? -1 : 1)); // älteste zuerst
    const ids = new Set(); this.leute = P.filter((p) => { const k = p.id; if (ids.has(k)) return false; ids.add(k); return true; }); // wer zweimal offen hat, zählt einmal
    const war = this.host?.peer, G = this.leute.filter((p) => (p.sameTab ? this.istG : p.q.g && p.q.L)); this.host = G[0] || (this.gruender || jetzt() - this.t0 > 2600 ? this.leute[0] : null) || null; // wer schon leitet, bleibt; sonst der Älteste
    for (const p of this.leute) if (!p.sameTab) this.hoere(p);
    if (this.gastgeber) { this.istG = true; this.leite(); } else if (this.host?.q.L) this.uebernimm(this.host.q.L); if (war && war !== this.host?.peer) this.uhr.L = []; this.beiWechsel(); this.beiNeu();
  }
  // ---------- Lobby: Plätze 0,1 = Team A, 2,3 = Team B; im Einzel nur 0 und 2
  leite() {
    if (!this.L) this.L = { modus: 'doppel', laenge: 2, zaehl: 0, ort: 'zufall', pl: [null, null, null, null], sp: null }; const L = this.L, da = new Set(this.leute.map((p) => p.id)), offen = L.modus === 'einzel' ? [0, 2] : [0, 2, 1, 3]; for (let i = 0; i < 4; i++) if (L.pl[i] && (!da.has(L.pl[i]) || !offen.includes(i))) L.pl[i] = null;
    for (const p of this.leute) { const w = p.q.w; if (Array.isArray(w) && w[1] !== (this.wn ||= {})[p.id]) { this.wn[p.id] = w[1]; const z = w[0] | 0; if (offen.includes(z) && !L.pl[z]) { const alt = L.pl.indexOf(p.id); if (alt >= 0) L.pl[alt] = null; L.pl[z] = p.id; } } if (!L.pl.includes(p.id)) { const f = offen.find((i) => !L.pl[i]); if (f != null) L.pl[f] = p.id; } } const j = JSON.stringify(L); if (j !== this.Lj) { this.Lj = j; this.sende({ g: 1, L: JSON.parse(j) }); }
  }
  uebernimm(L) { if (!L || !Array.isArray(L.pl)) return; this.Lj = null; this.L = { modus: L.modus === 'einzel' ? 'einzel' : 'doppel', laenge: zahl(L.laenge, 2, 1, 4) | 0, zaehl: zahl(L.zaehl, 0, 0, 2) | 0, ort: text(L.ort, 8), pl: L.pl.slice(0, 4).map((x) => (typeof x === 'string' ? x : null)), sp: L.sp }; if (this.istG) { this.istG = false; this.sende({ g: null, L: null }); } if (L.sp && L.sp.nr !== this.spielNr && L.sp.lebt) { this.spielNr = L.sp.nr; if (this.leute.some((p) => p.sameTab && L.sp.ak?.some((a) => a.id === p.id))) this.beiStart(L.sp); } }
  setze(o) { if (!this.gastgeber) return; Object.assign(this.L, o); if (o.modus === 'einzel' && this.leute.length > 2) this.L.modus = 'doppel'; this.leite(); this.beiNeu(); }
  platz(i) { this.sende({ w: [i, ++this.nr] }); if (this.gastgeber) { const p = this.leute.find((q) => q.sameTab); if (p) { p.q = { ...p.q, w: [i, this.nr] }; this.leite(); this.beiNeu(); } } }
  person(id) { return this.leute.find((p) => p.id === id) || null; }
  /** nur Gastgeber: Partie ansetzen. ak = Akteure [{id,name,look,li,team,ki,st,p}] */
  setzeAn(ak, o) { const nr = (Date.now() % 1e8) | 0; this.spielNr = nr; this.L.sp = { nr, ak, ...o, lebt: true }; this.leite(); this.neuesSpiel(); this.beiStart(this.L.sp); }
  beende() { if (this.gastgeber && this.L?.sp) { this.L.sp = null; this.leite(); } this.imSpiel = false; this.sende({ E: null, A: null, da: null, z: null }); }
  // ---------- Spiel: gemeinsame Uhr
  neuesSpiel() { this.imSpiel = true; this.ring = []; this.seq = 0; this.gelesen.clear(); this.start0 = null; this.zeilen.clear(); this.sende({ E: null, A: null, z: null, da: this.spielNr }); }
  puls() { if (!this.host && jetzt() - this.t0 > 2700) this.peers({ peers: this.R.peers() }); if (!this.gastgeber && this.host && this.imSpiel) this.sende({ pi: Math.round(jetzt()) }); }
  hoere(p) {
    const q = p.q, alt = this.zeilen.get(p.peer) || {}; if (q.pi && q.pi !== alt.pi) { alt.pi = q.pi; alt.an = jetzt() + this.uhr.off; if (this.gastgeber && this.imSpiel) { this.pong[p.peer] = [q.pi, 0, alt.an]; const po = {}; for (const k in this.pong) if (this.leute.some((x) => x.peer === k)) po[k] = [this.pong[k][0], Math.round(this.pong[k][2] * 10) / 10, Math.round((jetzt() + this.uhr.off) * 10) / 10]; this.sende({ po }); } } p.an = alt.an;
    if (this.host?.peer === p.peer && q.po) { const me = this.leute.find((x) => x.sameTab)?.peer, w = q.po[me]; if (Array.isArray(w) && w[0] !== alt.w0 && w[1]) { alt.w0 = w[0]; const n = jetzt(), rtt = n - w[0] - ((w[2] || w[1]) - w[1]); if (rtt >= 0 && rtt < 5000) { const off = (w[1] + (w[2] || w[1])) / 2 - (w[0] + n) / 2; this.uhr.L.push([rtt, off]); if (this.uhr.L.length > 14) this.uhr.L.shift(); const b = this.uhr.L.reduce((x, y) => (y[0] < x[0] ? y : x)); this.uhr.ziel = b[1]; this.uhr.rtt = b[0]; if (!this.uhr.fest || Math.abs(this.uhr.off - b[1]) > 60) { this.uhr.off = b[1]; this.uhr.fest = true; } } } }
    this.zeilen.set(p.peer, alt); if (!this.imSpiel || q.da !== this.spielNr) return;
    if (Array.isArray(q.A)) for (const z of q.A) if (Array.isArray(z) && z.length >= 7) this.beiEreignis('A', z, p); if (Array.isArray(q.E)) { let bis = this.gelesen.get(p.peer) ?? 0; for (const e of q.E) if (Array.isArray(e) && e[0] > bis) { bis = e[0]; this.beiEreignis(e[1], e[2] || {}, p); } this.gelesen.set(p.peer, bis); }
  }
  /** Uhr des Gastgebers in ms */
  uhrzeit(dt = 0) { if (this.gastgeber) { return jetzt() + this.uhr.off; } const u = this.uhr; if (u.ziel != null) { const d = u.ziel - u.off; u.off += Math.sign(d) * Math.min(Math.abs(d), dt * 12); } return jetzt() + u.off; }
  get bereitAlle() { return (this.L?.sp?.ak || []).filter((a) => !a.ki).every((a) => { const p = this.person(a.id); return !p || p.sameTab || p.q.da === this.spielNr; }); }
  ereignis(art, d) { this.ring.push([++this.seq, art, d]); if (this.ring.length > 9) this.ring.shift(); this.sende({ E: this.ring.slice(), A: this.ak || null }); }
  akteure(L) { this.ak = L; this.sende({ A: L }); }
  get ping() { return this.gastgeber ? 0 : this.uhr.rtt; }
}
export { r3 };
