// Paddle Party: Online-Dienst auf Cloudflare Workers. Ein Raum = ein Durable Object.
// "foyer" ist das gemeinsame Foyer mit Weltrangliste, "p12345" eine Lobby. Der Server reicht Zustände nur weiter und speichert die Rangliste und, wer möchte, ein Konto (E-Mail, Prüfwert des Passworts, Spielstand).
import { DurableObject } from 'cloudflare:workers';
const RAUM = /^(foyer|p\d{5})$/, PEER = /^[a-z0-9]{12}$/;
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('paddle-party:' + s)))].slice(0, 10).map((b) => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/ws\/([a-z0-9]+)$/.exec(u.pathname); if (!m) return env.ASSETS.fetch(req);
    if (!RAUM.test(m[1])) return new Response('Unbekannter Raum', { status: 404 }); if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    const o = req.headers.get('Origin'); if (!o || new URL(o).host !== u.host) return new Response('Fremde Seite', { status: 403 });
    return env.RAUM.get(env.RAUM.idFromName(m[1]), { locationHint: 'weur' }).fetch(req);
  },
};

/** Aussehen als eine Zahl, siehe public/js/aussehen.js */
const look = (v) => (Number.isInteger(v) && ((v >= 0 && v < 12) || (v >= 100 && v <= 310689891) || (v >= 400000000 && v <= 2064409599) || (v >= 3000000000 && v <= 29630553599) || (v >= 100000000000 && v < 632611072000)) ? v : 0);
const zahl = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d), text = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '');
const MAIL = /^[^\s@]{1,64}@[^\s@]{1,120}\.[^\s@]{2,24}$/, TOK = /^[0-9a-f]{64}$/, hex = (a) => [...new Uint8Array(a)].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Das Passwort selbst kommt hier nie an: Das Gerät schickt einen aufwendig daraus berechneten Wert, gespeichert wird davon nur ein gesalzener Prüfwert */
const pruefwert = async (salz, tok) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salz + ':' + tok))); const gleich = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export class Raum extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.tempo = new WeakMap(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  get foyer() { return this.ctx.id.name === 'foyer' || this.istFoyer; }
  tafel() { if (this.t) return; this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS rang (id TEXT PRIMARY KEY, punkte INTEGER, spiele INTEGER, zeit INTEGER, blatt TEXT)'); this.ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS nach_punkten ON rang (punkte)'); this.t = true; }
  async fetch(req) {
    this.istFoyer = new URL(req.url).pathname === '/ws/foyer'; const max = this.istFoyer ? 400 : 8; if (this.ctx.getWebSockets().length >= max) return new Response('Voll', { status: 503 });
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); b.serializeAttachment({ f: this.istFoyer, ip: (req.headers.get('CF-Connecting-IP') || '').slice(0, 45) }); return new Response(null, { status: 101, webSocket: a });
  }
  alle(j, ausser) { for (const w of this.ctx.getWebSockets()) if (w !== ausser && w.deserializeAttachment()?.peer) try { w.send(j); } catch { /* gerade weg */ } }
  async webSocketMessage(ws, roh) {
    if (typeof roh !== 'string' || roh.length > 9000) { ws.close(1009, 'zu groß'); return; }
    const t = this.tempo.get(ws) || { n: 0, z: Date.now() }; if (Date.now() - t.z > 1000) { t.n = 0; t.z = Date.now(); } if (++t.n > 90) return; this.tempo.set(ws, t);
    let m; try { m = JSON.parse(roh); } catch { return; } const ich = ws.deserializeAttachment() || {}; this.istFoyer = !!ich.f;
    if (m.t === 'hallo') { if (ich.peer || typeof m.s !== 'string' || m.s.length < 20 || m.s.length > 80 || !PEER.test(m.peer)) return; const id = await hash(m.s);
      for (const w of this.ctx.getWebSockets()) { const q = w.deserializeAttachment(); if (w !== ws && q?.peer === m.peer) { if (q.id !== id) { ws.close(4001, 'Kennung belegt'); return; } w.serializeAttachment({ f: q.f, ip: q.ip }); w.close(4000, 'neu verbunden'); } }
      ws.serializeAttachment({ f: ich.f, ip: ich.ip, peer: m.peer, id }); const da = []; for (const w of this.ctx.getWebSockets()) { const q = w.deserializeAttachment(); if (q?.peer && w !== ws) da.push([q.peer, q.id, q.n, q.p]); } ws.send(JSON.stringify({ t: 'du', id, da, rang: ich.f ? this.liste(id) : undefined, konto: ich.f ? this.kontoVon(id) : undefined })); this.alle(JSON.stringify({ t: 'neu', peer: m.peer, id }), ws); return; }
    if (!ich.peer) return;
    if (m.t === 'p' && m.p && typeof m.p === 'object') { if (JSON.stringify(m.p).length > 4600) return; m.p.id = ich.id; if (ich.f) ws.serializeAttachment({ ...ich, n: zahl(m.n, 0, 1e12, 0), p: m.p }); this.alle(JSON.stringify({ t: 'p', peer: ich.peer, id: ich.id, n: zahl(m.n, 0, 1e12, 0), p: m.p }), ws); }
    else if (m.t === 's' && !ich.f && PEER.test(m.an)) { for (const w of this.ctx.getWebSockets()) if (w.deserializeAttachment()?.peer === m.an) { w.send(JSON.stringify({ t: 's', von: ich.peer, d: m.d })); break; } }
    else if (m.t === 'konto' && ich.f) await this.konto(ws, ich, m); else if (m.t === 'rang' && ich.f) this.sichere(ws, ich.id, m.b); else if (m.t === 'loesch' && ich.f) { this.tafel(); this.ctx.storage.sql.exec('DELETE FROM rang WHERE id = ?', ich.id); this.konten(); this.ctx.storage.sql.exec('DELETE FROM konto WHERE id = ?', ich.id); this.alle(JSON.stringify({ t: 'rangweg', id: ich.id })); }
  }
  // ---------- Konto
  konten() { if (this.kt) return; const q = this.ctx.storage.sql; q.exec('CREATE TABLE IF NOT EXISTS konto (mail TEXT PRIMARY KEY, id TEXT UNIQUE, salz TEXT, wert TEXT, s TEXT, daten TEXT, zeit INTEGER)'); q.exec('CREATE TABLE IF NOT EXISTS versuch (k TEXT, zeit INTEGER)'); this.kt = true; }
  kontoVon(id) { this.konten(); const k = this.ctx.storage.sql.exec('SELECT mail, daten, zeit FROM konto WHERE id = ?', id).toArray()[0]; return k ? { mail: k.mail, z: k.zeit, d: JSON.parse(k.daten || 'null') } : null; }
  /** Bremse gegen Ausprobieren: je Adresse 8 und je Anschluss 30 Fehlversuche in zehn Minuten */
  gebremst(mail, ip) { const q = this.ctx.storage.sql; q.exec('DELETE FROM versuch WHERE zeit < ?', Date.now() - 6e5); const n = (k) => q.exec('SELECT COUNT(*) AS n FROM versuch WHERE k = ?', k).one().n; return n('m' + mail) >= 8 || n('i' + ip) >= 30; }
  merkeVersuch(mail, ip) { const q = this.ctx.storage.sql, z = Date.now(); q.exec('INSERT INTO versuch VALUES (?, ?), (?, ?)', 'm' + mail, z, 'i' + ip, z); }
  async konto(ws, ich, m) {
    this.konten(); const q = this.ctx.storage.sql, sag = (o) => ws.send(JSON.stringify({ t: 'konto', nr: m.nr, ...o })), daten = (d) => { const j = d && typeof d === 'object' ? JSON.stringify(d) : 'null'; return j.length < 8000 ? j : 'null'; };
    if (m.art === 'sichern') { const j = daten(m.d); if (j !== 'null') q.exec('UPDATE konto SET daten = ?, zeit = ? WHERE id = ?', j, zahl(m.z, 0, 1e14, Date.now()), ich.id); return; }
    if (m.art === 'wechsel') { if (!TOK.test(m.tok)) return; const salz = hex(crypto.getRandomValues(new Uint8Array(16))); const w = await pruefwert(salz, m.tok); const r = q.exec('UPDATE konto SET salz = ?, wert = ? WHERE id = ?', salz, w, ich.id); sag({ ok: r.rowsWritten > 0 }); return; }
    const mail = text(m.mail, 200).toLowerCase(); if (!MAIL.test(mail) || !TOK.test(m.tok)) { sag({ fehler: 'mail' }); return; } if (this.gebremst(mail, ich.ip)) { sag({ fehler: 'bremse' }); return; }
    if (m.art === 'neu') {
      if (typeof m.s !== 'string' || (await hash(m.s)) !== ich.id) return; const salz = hex(crypto.getRandomValues(new Uint8Array(16))), w = await pruefwert(salz, m.tok); if (q.exec('SELECT 1 FROM konto WHERE mail = ?', mail).toArray().length) { this.merkeVersuch(mail, ich.ip); sag({ fehler: 'vergeben' }); return; } if (q.exec('SELECT 1 FROM konto WHERE id = ?', ich.id).toArray().length) { sag({ fehler: 'schon' }); return; }
      this.merkeVersuch('', ich.ip); q.exec('INSERT INTO konto VALUES (?, ?, ?, ?, ?, ?, ?)', mail, ich.id, salz, w, m.s, daten(m.d), Date.now()); sag({ ok: true, mail });
    } else if (m.art === 'rein') { const k = q.exec('SELECT * FROM konto WHERE mail = ?', mail).toArray()[0], w = await pruefwert(k?.salz || 'x', m.tok); if (!k || !gleich(w, k.wert)) { this.merkeVersuch(mail, ich.ip); sag({ fehler: 'falsch' }); return; } q.exec('DELETE FROM versuch WHERE k = ?', 'm' + mail); sag({ ok: true, mail, s: k.s, d: JSON.parse(k.daten || 'null'), z: k.zeit }); }
  }
  liste(id) { this.tafel(); const L = this.ctx.storage.sql.exec('SELECT id, blatt FROM rang ORDER BY punkte DESC LIMIT 300').toArray(); if (!L.some((r) => r.id === id)) L.push(...this.ctx.storage.sql.exec('SELECT id, blatt FROM rang WHERE id = ?', id).toArray()); return L.map((r) => JSON.parse(r.blatt)); }
  /** Eigenes Ergebnisblatt sichern. Sprünge, die sich mit neuen Partien nicht erklären lassen, werden abgeschnitten */
  sichere(ws, id, e) {
    if (!e || typeof e !== 'object') return; this.tafel(); const jetzt = Date.now(), alt = this.ctx.storage.sql.exec('SELECT * FROM rang WHERE id = ?', id).toArray()[0], B = alt ? JSON.parse(alt.blatt) : null; const siege = zahl(e.siege, 0, 1e6, 0) | 0, nied = zahl(e.nied, 0, 1e6, 0) | 0; let spiele = siege + nied; const vor = alt ? alt.spiele : 0; if (!spiele && !alt) return; if (alt && spiele < vor) return;
    const neu = spiele - vor, erlaubt = alt ? Math.min(60, 3 + (jetzt - alt.zeit) / 45000) : 40; if (neu > erlaubt) return; const p0 = alt ? alt.punkte : 1000; let p = Math.round(zahl(e.punkte, 100, 4000, p0)); p = Math.min(p0 + 75 * neu, Math.max(p0 - 75 * neu, p));
    const d = { id, name: text(e.name, 14) || 'Spieler', look: look(e.look), li: !!e.li, punkte: p, best: Math.max(p, B?.best || 1000), siege, nied, serie: zahl(e.serie, -999, 999, 0) | 0, v: zahl(e.v, 0, 1e9, 0) | 0, letzte: (Array.isArray(e.letzte) ? e.letzte : []).slice(0, 12).map((x) => ({ s: x?.s ? 1 : 0, d: zahl(x?.d, -99, 99, 0) | 0, e: text(x?.e, 17), g: text(x?.g, 40), o: x?.o ? 1 : 0, t: zahl(x?.t, 0, 1e14, 0) })) };
    const j = JSON.stringify(d); if (alt && j === alt.blatt) return; this.ctx.storage.sql.exec('INSERT OR REPLACE INTO rang VALUES (?, ?, ?, ?, ?)', id, p, spiele, neu ? jetzt : (alt?.zeit ?? jetzt), j); this.alle(JSON.stringify({ t: 'rang', b: d }));
  }
  weg(ws) { const q = ws.deserializeAttachment(); if (q?.peer) { ws.serializeAttachment({ f: q.f, ip: q.ip }); this.alle(JSON.stringify({ t: 'x', peer: q.peer }), ws); } }
  webSocketClose(ws, c) { this.weg(ws); try { ws.close(c === 1006 || c === 1005 ? 1000 : c); } catch { /* schon zu */ } } webSocketError(ws) { this.weg(ws); }
}
