// Profil, Punkte und Weltrangliste. Jeder führt sein eigenes Ergebnisblatt; es liegt am Gerät, in der gemeinsamen Datenbank und wandert mit der Anwesenheit mit.
import { pruefe } from './aussehen.js';
const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ohne Speicher */ } };
const zahl = (v, d = 0, a = -1e9, b = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d), text = (v, n = 16) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '');
export { text, zahl };
/** Level wie im echten Padel: 0.5 bis 7.0 */
export const level = (p) => Math.min(7, Math.max(0.5, 1 + (p - 700) / 1500 * 5)).toFixed(1).replace('.', ',');
// Computergegner bilden die Leiter, damit es immer jemanden zum Überholen gibt. Erfundene Namen, in der Liste als KI gekennzeichnet.
const V = ['Pepe', 'Lena', 'Marco', 'Ines', 'Tobi', 'Carla', 'Jakob', 'Nora', 'Rafa', 'Mira', 'Xaver', 'Luisa', 'Dario', 'Paula', 'Emil', 'Sofia', 'Bruno', 'Alma', 'Timo', 'Vera'], N = ['Kante', 'Lob', 'Glas', 'Volley', 'Bandeja', 'Netzer', 'Gitter', 'Smash', 'Ecke', 'Filz', 'Pala', 'Doppel'];
export const KI = Array.from({ length: 90 }, (_, i) => { const t = i / 89, p = Math.round(2380 - 1780 * Math.pow(t, 0.82) + Math.sin(i * 7.3) * 9), s = 30 + (i * 37) % 160; return { id: 'ki-' + i, ki: true, name: V[(i * 7) % 20] + ' ' + N[(i * 5 + (i / 12 | 0)) % 12], look: /^(Lena|Ines|Carla|Nora|Mira|Luisa|Paula|Sofia|Alma|Vera)$/.test(V[(i * 7) % 20]) ? [1, 4, 7, 10][i % 4] : [0, 3, 5, 6, 8, 9, 11, 2][i % 8], punkte: p, siege: Math.round(s * (0.72 - 0.44 * t)), nied: Math.round(s * (0.28 + 0.44 * t)) }; }).sort((a, b) => b.punkte - a.punkte);
export const kiStaerke = (p) => Math.min(0.97, Math.max(0.06, (p - 560) / 1700));
/** erwarteter Punktestand aus zwei Teamstärken */
const erwart = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

export class Rang {
  constructor() { this.ich = this.sauber(lies('paddleparty.profil', null)) || null; this.freunde = lies('paddleparty.freunde', {}); this.alle = new Map(); this.db = null; this.schreibt = null; this.uid = null; this.beiNeu = () => {}; this.gesichert = 0; }
  sauber(o) { if (!o || typeof o !== 'object' || !text(o.id, 200)) return null; return { id: text(o.id, 200), name: text(o.name) || 'Spieler', look: pruefe(o.look), li: !!o.li, punkte: Math.round(zahl(o.punkte, 1000, 100, 9999)), siege: zahl(o.siege, 0, 0, 1e6) | 0, nied: zahl(o.nied, 0, 0, 1e6) | 0, serie: zahl(o.serie, 0, -999, 999) | 0, best: Math.round(zahl(o.best, 1000, 0, 9999)), v: zahl(o.v, 0) | 0, letzte: (Array.isArray(o.letzte) ? o.letzte : []).slice(0, 12).map((e) => ({ s: e?.s ? 1 : 0, d: zahl(e?.d) | 0, e: text(e?.e, 17), g: text(e?.g, 40), o: e?.o ? 1 : 0, t: zahl(e?.t) })) }; }
  neu(name, look, li) { this.ich = this.sauber({ id: this.uid || 'g-' + Math.random().toString(36).slice(2, 12), name, look, li, punkte: 1000, best: 1000, v: 1 }); this.speichere(); return this.ich; }
  aendere(o) { Object.assign(this.ich, o); this.ich = this.sauber(this.ich); this.speichere(); }
  speichere() { this.ich.v++; merke('paddleparty.profil', this.ich); this.schreib(this.ich); this.beiNeu(); }
  /** Datenbank dazunehmen, sobald sie da ist. db/uid/schreibt kommen aus der Umgebung und können fehlen */
  async verbinde(db, uid, schreibt) {
    this.db = db; this.uid = uid; this.schreibt = schreibt; if (this.ich && uid && this.ich.id !== uid) { this.ich.id = uid; merke('paddleparty.profil', this.ich); } if (!db) return;
    db.collection('rang').onSnapshot((q) => { if (!q.metadata?.fromCache) { const da = new Set(q.docs.map((d) => d.id)); for (const [id, e] of this.alle) if (e.db && !da.has(id) && id !== this.ich?.id) this.alle.delete(id); } for (const d of q.docs) { const e = this.sauber(d.data()); if (!e || e.id !== d.id) continue; this.nimm(e, true); if (uid && e.id === uid && (!this.ich || e.v > this.ich.v)) { this.ich = e; merke('paddleparty.profil', e); this.beiProfil?.(); } } if (this.ich && !q.metadata?.fromCache) { const da = this.alle.get(this.ich.id); if (!da || da.v < this.ich.v) this.schreib(this.ich); } this.beiNeu(); }, () => {});
    if (uid) try { const s = await db.doc('data/users/' + uid + '/freunde').get(); const f = s.exists ? s.data()?.liste : null; if (f && typeof f === 'object') { for (const k in f) if (!this.freunde[k]) this.freunde[k] = { name: text(f[k]?.name) || 'Freund', look: pruefe(f[k]?.look) }; merke('paddleparty.freunde', this.freunde); this.beiNeu(); } } catch { /* nur lokal */ }
  }
  /** Blatt eines anderen merken; wer schreiben darf, sichert es auch für Gäste ohne Schreibrecht */
  nimm(e, ausDb = false) { const a = this.alle.get(e.id); if (a && a.v >= e.v && (a.db || !ausDb)) return; const q = { ...e, db: ausDb || (a?.db && a.v >= e.v) }; if (!a || e.v >= a.v) this.alle.set(e.id, q); else if (ausDb) a.db = false; if (!ausDb && this.schreibt && !q.db) this.schreib(e); if (this.freunde[e.id]) { const f = this.freunde[e.id]; if (f.name !== e.name || f.look !== e.look) { f.name = e.name; f.look = e.look; merke('paddleparty.freunde', this.freunde); } } }
  schreib(e) { if (e === this.ich) this.nimmLokal(e); if (!this.db || this.schreibt === false) return; const warte = (this.wq ||= new Map()); warte.set(e.id, JSON.parse(JSON.stringify(e))); if (this.wl) return; this.wl = true; (async () => { while (warte.size) { const [id, d] = warte.entries().next().value; warte.delete(id); try { delete d.db; await this.db.doc('rang/' + id).set(d); const a = this.alle.get(id); if (a && a.v <= d.v) a.db = true; } catch (x) { if (x?.code === 'invalid_argument') this.schreibt = false; break; } } this.wl = false; })(); }
  nimmLokal(e) { this.alle.set(e.id, { ...e }); }
  freund(p, an = !this.freunde[p.id]) { if (an) this.freunde[p.id] = { name: p.name, look: p.look }; else delete this.freunde[p.id]; merke('paddleparty.freunde', this.freunde); if (this.db && this.uid) this.db.doc('data/users/' + this.uid + '/freunde').set({ liste: this.freunde }).catch(() => {}); this.beiNeu(); return an; }
  /** Weltrangliste, beste zuerst. art: 'alle' | 'echt' | 'freunde' */
  liste(art = 'alle') { const L = [...this.alle.values()].filter((e) => e.id !== this.ich?.id); if (this.ich) L.push({ ...this.ich, ich: true }); let R = L; if (art === 'alle') R = [...L, ...KI]; else if (art === 'freunde') R = L.filter((e) => e.ich || this.freunde[e.id]); R.sort((a, b) => b.punkte - a.punkte || b.siege - a.siege); return R.map((e, i) => ({ ...e, platz: i + 1 })); }
  platz(art = 'alle') { return this.liste(art).find((e) => e.ich)?.platz ?? 0; }
  /** Gegner und Partner fürs Einzelspiel: Leiternachbarn nahe am eigenen Punktestand */
  gegner(n, versatz = 0) { const z = (this.ich?.punkte ?? 1000) + versatz, L = [...KI].sort((a, b) => Math.abs(a.punkte - z) - Math.abs(b.punkte - z)).slice(0, 9 + n); for (let i = L.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, n); }
  /** Ergebnis werten. wir/die: Punktestände der Teams, sieg, stand 'a:b', gegner Namen, online */
  werte({ wir, die, sieg, stand, gegner, online, abstand = 1 }) {
    const m = (L) => L.reduce((s, x) => s + x, 0) / Math.max(1, L.length), E = erwart(m(wir), m(die)), i = this.ich, sp = i.siege + i.nied, K = (sp < 10 ? 44 : 30) * (online ? 1 : 0.8); let d = Math.round(K * ((sieg ? 1 : 0) - E) * (sieg ? 1 + 0.12 * Math.max(0, abstand - 1) : 1)); if (sieg) d = Math.max(3, d); else d = Math.min(-1, d); const vor = this.platz(), alt = i.punkte; i.punkte = Math.max(100, i.punkte + d); d = i.punkte - alt; i.best = Math.max(i.best, i.punkte); if (sieg) i.siege++; else i.nied++; i.serie = sieg ? Math.max(1, i.serie + 1) : Math.min(-1, i.serie - 1); i.letzte.unshift({ s: sieg ? 1 : 0, d, e: stand, g: gegner, o: online ? 1 : 0, t: Date.now() }); i.letzte.length = Math.min(12, i.letzte.length); this.speichere(); return { d, alt, neu: i.punkte, vor, platz: this.platz() };
  }
}
