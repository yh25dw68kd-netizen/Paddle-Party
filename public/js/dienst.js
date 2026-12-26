// Eigener Online-Dienst ohne Anmeldung. Gleiche Schnittstelle wie im Claude-Artefakt: use('room' | 'db' | 'user').
// In einer Lobby läuft das Spiel über zwei Wege: direkt von Gerät zu Gerät (WLAN, LAN oder Internet) und über den Server.
// Jede Meldung trägt eine laufende Nummer, die neueste gewinnt. Steht die direkte Leitung, sendet der Server-Weg nur noch zur Sicherheit mit.
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* ohne Speicher */ } return null; };
const zufall = (n) => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map((b) => (b % 36).toString(36)).join(''); };
let S = LS('paddleparty.schluessel'); if (!S || S.length < 20) { S = zufall(32); LS('paddleparty.schluessel', S); }
const EIS = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }], jetzt = () => performance.now();

class Raum {
  constructor(name) {
    this.name = name; this.ich = zufall(12); this.id = null; this.P = new Map(); this.mein = {}; this.nr = 0; this.H = new Set(); this.K = new Set(); this.leitungen = new Map(); this.zu = false; this.an = false; this.versuch = 0; this.snap = []; this.letzteWs = 0; this.bereit = new Promise((r, x) => { this.ok = r; this.nein = x; }); this.bereit.catch(() => {}); this.verbinde(); this.uhr = setInterval(() => this.puls(), 100);
  }
  verbinde() {
    if (this.zu) return; const w = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.name}`); w.onopen = () => w.send(JSON.stringify({ t: 'hallo', s: S, peer: this.ich })); w.onmessage = (e) => { this.gehoert = jetzt(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } this.hoere(m); };
    w.onclose = () => { if (this.ws !== w) return; const war = this.an; this.an = false; if (war) for (const f of this.K) f(false); if (this.zu) return; if (++this.versuch > 4 && !this.id && this.name !== 'foyer') this.nein({ code: 'upstream_error' }); setTimeout(() => this.verbinde(), Math.min(8000, 400 * 2 ** Math.min(5, this.versuch)) * (0.7 + Math.random() * 0.6)); }; this.gehoert = jetzt();
  }
  hoere(m) {
    if (m.t === 'du') { this.id = m.id; this.an = true; this.versuch = 0; const da = new Set(m.da.map((x) => x[0])); for (const k of [...this.P.keys()]) if (!da.has(k)) this.entferne(k); for (const [peer, id, n, p] of m.da) { this.neu(peer, id); if (p) this.nimm(peer, n, p); } if (m.rang) this.beiRang?.(m.rang, true); this.sendeWs(true); this.ok(this); for (const f of this.K) f(true); this.melde(); }
    else if (m.t === 'neu') { this.neu(m.peer, m.id); if (this.name !== 'foyer') this.sendeWs(true); this.melde(); } else if (m.t === 'p') this.nimm(m.peer, m.n, m.p, m.id); else if (m.t === 'x') { const L = this.leitungen.get(m.peer); if (L?.lebt) { L.serverWeg = jetzt(); } else this.entferne(m.peer); }
    else if (m.t === 's') this.signal(m.von, m.d); else if (m.t === 'rang') this.beiRang?.([m.b], false); else if (m.t === 'rangweg') this.beiWeg?.(m.id);
  }
  neu(peer, id) { let q = this.P.get(peer); if (!q) { q = { peer, id, n: -1, p: null, z: jetzt() }; this.P.set(peer, q); } const L = this.leitungen.get(peer); if (L) L.serverWeg = 0; if (this.name !== 'foyer' && !L && this.ich < peer) this.leitung(peer, true); }
  entferne(peer) { this.P.delete(peer); const L = this.leitungen.get(peer); if (L) { this.leitungen.delete(peer); L.pc.close(); } this.melde(); }
  nimm(peer, n, p, id) { const q = this.P.get(peer) || (id ? (this.neu(peer, id), this.P.get(peer)) : null); if (!q || !p) return; const still = this.stumm(q); q.z = jetzt(); if (n <= q.n) { if (still) this.melde(); return; } q.n = n; q.p = { ...p, id: q.id }; q.ob = null; this.melde(); }
  /** In der Lobby meldet sich jeder alle paar Sekunden. Wer verstummt (Handy gesperrt, Netz weg), gilt als weg, bis er sich wieder meldet */
  stumm(q) { return this.name !== 'foyer' && jetzt() - q.z > 7000; }
  // ---------- direkte Leitung
  leitung(peer, ruft) {
    let pc; try { pc = new RTCPeerConnection({ iceServers: EIS }); } catch { return null; } const L = { pc, peer, dc: null, lebt: false, pong: 0, rtt: 0, eis: [] }; this.leitungen.set(peer, L); const s = (d) => this.roh({ t: 's', an: peer, d }); pc.onicecandidate = (e) => { if (e.candidate) s({ c: e.candidate.toJSON() }); }; pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState) && this.leitungen.get(peer) === L) { L.lebt = false; this.leitungen.delete(peer); pc.close(); if (L.serverWeg) this.entferne(peer); else if (this.P.has(peer) && this.ich < peer && !this.zu) setTimeout(() => { if (this.P.has(peer) && !this.leitungen.has(peer) && !this.zu) this.leitung(peer, true); }, 4000); } };
    const kanal = (dc) => { L.dc = dc; dc.onopen = () => { L.pong = jetzt(); this.sendeDc(L); this.artVon(L); }; dc.onmessage = (e) => { if (this.leitungen.get(peer) !== L) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'i') { if (dc.readyState === 'open') dc.send(JSON.stringify({ t: 'o', z: m.z })); } else if (m.t === 'o') { L.pong = jetzt(); L.rtt = L.rtt ? L.rtt * 0.7 + (jetzt() - m.z) * 0.3 : jetzt() - m.z; L.lebt = true; } else if (m.t === 'p') this.nimm(peer, m.n, m.p); }; };
    if (ruft) { kanal(pc.createDataChannel('spiel', { ordered: false, maxRetransmits: 0 })); pc.createOffer().then((o) => pc.setLocalDescription(o)).then(() => s({ b: pc.localDescription })).catch(() => {}); } else pc.ondatachannel = (e) => kanal(e.channel); return L;
  }
  async signal(von, d) { try { if (!d) return; let L = this.leitungen.get(von); if (d.b) { if (d.b.type === 'offer') { if (L) { this.leitungen.delete(von); L.pc.close(); } L = this.leitung(von, false); if (!L) return; await L.pc.setRemoteDescription(d.b); await L.pc.setLocalDescription(await L.pc.createAnswer()); this.roh({ t: 's', an: von, d: { b: L.pc.localDescription } }); } else if (L) await L.pc.setRemoteDescription(d.b); if (L) for (const c of L.eis.splice(0)) await L.pc.addIceCandidate(c); } else if (d.c && L) { if (L.pc.remoteDescription) await L.pc.addIceCandidate(d.c); else L.eis.push(d.c); } } catch { /* dann eben über den Server */ } }
  async artVon(L) { try { await new Promise((r) => setTimeout(r, 800)); const st = await L.pc.getStats(); let paar = null; st.forEach((x) => { if (x.type === 'candidate-pair' && x.state === 'succeeded' && (x.nominated || x.selected)) paar = x; }); if (paar) { const a = st.get(paar.localCandidateId), b = st.get(paar.remoteCandidateId); L.art = a?.candidateType === 'host' && b?.candidateType !== 'srflx' ? 'WLAN' : 'direkt'; } } catch { /* nur Anzeige */ } }
  /** Welcher Weg läuft gerade? */
  weg() { const L = [...this.leitungen.values()].filter((l) => l.lebt); const n = this.P.size; if (!n || L.length < n) return { art: 'Server', rtt: 0 }; return { art: L.every((l) => l.art === 'WLAN') ? 'WLAN' : 'direkt', rtt: Math.max(...L.map((l) => l.rtt)) }; }
  get alleDirekt() { let n = 0; for (const k of this.P.keys()) { const L = this.leitungen.get(k); if (!L?.lebt) return false; n++; } return n > 0; }
  // ---------- senden
  roh(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  sendeWs(sofort) { this.wsNr = this.nr; this.letzteWs = jetzt(); if (this.an || sofort) this.roh({ t: 'p', n: this.nr, p: this.mein }); }
  sendeDc(L) { if (L.dc?.readyState === 'open' && L.dc.bufferedAmount < 60000) L.dc.send(JSON.stringify({ t: 'p', n: this.nr, p: this.mein })); }
  spuele() { this.plan = 0; this.letzte = jetzt(); for (const L of this.leitungen.values()) this.sendeDc(L); if (!this.alleDirekt || jetzt() - this.letzteWs > 900) this.sendeWs(); }
  puls() {
    const n = jetzt(); if (this.name !== 'foyer') { if (this.an && n - this.letzteWs > 2500) this.sendeWs(); let k = 0; for (const q of this.P.values()) if (this.stumm(q)) k++; if (k !== (this.stille || 0)) { this.stille = k; this.melde(); } } if (n - (this.pingT || 0) > 500) { this.pingT = n; for (const L of this.leitungen.values()) { if (L.dc?.readyState === 'open') L.dc.send(JSON.stringify({ t: 'i', z: n })); if (L.lebt && n - L.pong > 1600) L.lebt = false; if (L.serverWeg && (!L.lebt || n - L.serverWeg > 20000)) this.entferne(L.peer); } }
    if (this.leitungen.size && n - (this.letzte || 0) > 90 && (this.nach || 0) !== this.nr) { this.nach = this.nr; for (const L of this.leitungen.values()) this.sendeDc(L); } if (this.wsNr !== this.nr && n - this.letzteWs > 900) this.sendeWs(); if (this.an && n - this.gehoert > 20000 && n - (this.pT || 0) > 5000) { this.pT = n; this.ws.send('ping'); } if (this.an && n - this.gehoert > 32000) this.ws.close();
  }
  async presence(o) { let anders = false; for (const k in o) { if (o[k] == null) { if (k in this.mein) { delete this.mein[k]; anders = true; } } else { this.mein[k] = o[k]; anders = true; } } if (!anders) return; this.mein = { ...this.mein }; this.nr = Math.max(this.nr + 1, Date.now() - 17e11); this.selbst = null; if (!this.plan) { const t = jetzt() - (this.letzte || 0); this.plan = setTimeout(() => this.spuele(), Math.max(0, (o.E && this.leitungen.size ? 8 : 33) - t)); } this.melde(); }
  // ---------- Schnittstelle
  bau() { this.selbst ||= { peer: this.ich, by: this.id, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: { ...this.mein, id: this.id || this.mein.id }, updatedAt: Date.now() }; const R = [this.selbst]; for (const q of this.P.values()) if (q.p && !this.stumm(q)) R.push(q.ob ||= { peer: q.peer, by: q.id, isMe: q.id === this.id, sameTab: false, kind: 'viewer', guest: false, presence: q.p, updatedAt: Date.now() }); return R; }
  melde() { if (this.mT || this.zu) return; this.mT = true; queueMicrotask(() => { this.mT = false; if (this.zu) return; this.snap = this.bau(); for (const f of this.H) f({ peers: this.snap, joined: [], left: [], updated: [] }); }); }
  peers() { return this.snap; } onPeers(f) { this.H.add(f); this.melde(); return () => this.H.delete(f); } connected() { return this.an; } onConnection(f) { this.K.add(f); setTimeout(() => f(this.an), 0); return () => this.K.delete(f); }
  async join(name) { const r = new Raum(name); try { await Promise.race([r.bereit, new Promise((_, x) => setTimeout(() => x({ code: 'upstream_error' }), 9000))]); } catch (e) { r.leave(); throw e; } return r; }
  async leave() { if (this.zu) return; this.zu = true; clearInterval(this.uhr); clearTimeout(this.plan); this.H.clear(); this.K.clear(); for (const L of this.leitungen.values()) L.pc.close(); this.leitungen.clear(); this.ws?.close(1000); }
}
const foyer = new Raum('foyer'), rang = new Map(), hoerer = new Set(); let geladen = false;
const schnapp = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: !geladen, hasPendingWrites: false } }), rufe = () => { const docs = [...rang].map(([id, d]) => schnapp(id, d)); for (const f of hoerer) f({ docs, size: docs.length, metadata: { fromCache: !geladen } }); };
foyer.beiRang = (L, ganz) => { if (ganz) { geladen = true; rang.clear(); } for (const e of L) if (e?.id) rang.set(e.id, e); rufe(); }; foyer.beiWeg = (id) => { rang.delete(id); rufe(); };
// Rangliste liegt beim Dienst, die Freundesliste bleibt auf diesem Gerät
const db = { collection: () => ({ onSnapshot(f) { hoerer.add(f); if (geladen) rufe(); return () => hoerer.delete(f); } }), doc: (p) => ({ async get() { return schnapp(p, null); }, async set(d) { if (!p.startsWith('rang/')) return; if (!foyer.an) throw { code: 'unavailable' }; if (d.id === foyer.id) foyer.roh({ t: 'rang', b: d }); } }) };
export const dienst = { async use(n) { if (n === 'db') return db; await foyer.bereit; return n === 'room' ? foyer : n === 'user' ? { id: async () => foyer.id, can: async () => true } : null; }, loesche() { foyer.roh({ t: 'loesch' }); for (const k of ['profil', 'freunde', 'schluessel', 'optionen']) try { localStorage.removeItem('paddleparty.' + k); } catch { /* egal */ } }, foyer };
