// Tutorial: Übungen auf dem echten Platz mit einer Trainerin. Der Spielkern bleibt derselbe, hier werden nur Zuspiele gemacht und Schläge bewertet
import { SD, seite } from './match.js'; import { loese, HX, HZ, DT } from './physik.js';
const { abs, hypot, max, min, sign, PI } = Math, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), rnd = (a, b) => a + Math.random() * (b - a);
const WARUM = { Netz: 'Der Ball ging ins Netz.', 'Zu kurz': 'Der Ball war zu kurz.', Aus: 'Zu weit: Der Ball ging direkt an die Wand.', Gitter: 'Der Ball ging ans Gitter.' };
/** p: Zuspiel {z, x, T, von}, ok(h, l): h = eigener Schlag, l = Landepunkt aus eigener Sicht (x rechts, z nach vorn) */
export const UEBUNG = [
  { id: 'laufen', t: 'Laufen', s: 'Linken Daumen auflegen und in die Richtung ziehen. Lauf zu den Kreisen.', g: 'laufen', taste: 'W A S D', ziel: 3, wege: [[-1.7, 4], [1.8, 7.2], [0, 3]] },
  { id: 'schlagen', t: 'Schlagen', s: 'Tipp rechts, wenn der Ball kommt. Zum Ball hilft dir die Laufhilfe.', g: 'tippen', taste: 'Leertaste', ziel: 2, p: { z: 5.2, T: 1.15 }, ok: () => true, gut: 'Der sitzt!' },
  { id: 'kraft', t: 'Kraft und Timing', s: 'Halten lädt Kraft auf. Lass genau beim Treffen los, dann wird der Schlag perfekt.', g: 'halten', taste: 'Leertaste halten', ziel: 2, p: { z: 5.4, T: 1.3 }, ok: (h) => h.p > 0.3 || h.perfekt, nein: 'Länger halten, damit mehr Kraft dahinter ist.', gut: (h) => (h.perfekt ? 'Perfekt getroffen!' : 'Schön kräftig!') },
  { id: 'richtung', t: 'Richtung', s: 'Zieh beim Schlagen zur Seite. Der Ball geht dorthin, wo der Kreis ist.', g: 'seite', taste: 'J und L', ziel: 2, p: { z: 5.2, T: 1.25 }, zeig: (n) => [(n ? 1 : -1) * 1.9, -6.8], ok: (h, l, n) => l.x * (n ? 1 : -1) > 0.35, nein: (n) => (n ? 'Zieh nach rechts, zum Kreis.' : 'Zieh nach links, zum Kreis.') },
  { id: 'lob', t: 'Lob', s: 'Nach oben wischen spielt hoch über die Gegner. Gut, wenn sie vorne am Netz stehen.', g: 'hoch', taste: 'I', ziel: 1, p: { z: 5.4, T: 1.3 }, vorn: true, ok: (h) => h.k === 'lob', nein: 'Wisch nach oben, dann fliegt er hoch.' },
  { id: 'smash', t: 'Smash', s: 'Kommt der Ball hoch, wisch nach unten.', g: 'runter', taste: 'K', ziel: 1, p: { z: 6.9, T: 1.75, hoch: true }, platz: [0, 4.4], ok: (h) => h.k === 'smash' || h.k === 'kick', nein: 'Wisch nach unten, solange der Ball noch oben ist.' },
  { id: 'voll', t: 'Voller Smash', s: 'Früh nach unten wischen und halten, dabei ruhig im Feld stehen. So wird er am stärksten und genauesten. Schräg wischen gibt die Ecke vor.', g: 'runterhalten', taste: 'K halten', ziel: 1, p: { z: 6.7, T: 2.0, hoch: true }, platz: [0, 4.2], ok: (h) => h.lad > 0.35, nein: 'Fast! Wisch früher nach unten und halt länger.', gut: 'Volle Kraft!' },
  { id: 'glas', t: 'Über das Glas', s: 'Nach dem Aufspringen darf der Ball ans Glas. Lass ihn vorbei und tipp erst, wenn er zurückprallt.', g: 'tippen', taste: 'Leertaste', ziel: 2, p: { z: 7.5, T: 0.98, glas: true }, platz: [0, 7.4], ok: (h) => h.gl, nein: 'Das war noch vor dem Glas. Warte, bis er abprallt.', gut: 'Genau so!' },
  { id: 'eng', t: 'Eng an der Wand', info: ['Je näher, tiefer und langsamer der Ball am Glas ist, desto schwerer kommt er zurück.', 'Gut für dich: Weiche Bälle, die beim Gegner am Glas liegen bleiben, sind genauso schwer für ihn.', 'Direkt an der Wand spielt deine Figur manchmal über das eigene Glas zurück.'] },
  { id: 'aufschlag', t: 'Aufschlag', s: 'Der Ball muss schräg gegenüber ins Feld. Mit dem Joystick rückst du zur Seite, dann rechts tippen oder halten. Nach oben wischen spielt hoch, nach unten kurz.', g: 'tippen', taste: 'Leertaste', ziel: 1, auf: true },
  { id: 'draussen', t: 'Raus aus dem Käfig', s: 'Fliegt der Ball seitlich hinaus, darfst du ihn draußen holen. Lauf durch die Tür neben dem Netz und wieder zurück.', g: 'laufen', taste: 'W A S D', ziel: 2, wege: [['aus', 3.2], [-1, 3.6]] },
  { id: 'regeln', t: 'Die Regeln', info: ['Der Ball darf bei dir einmal aufspringen, danach musst du ihn spielen.', 'Erst Boden, dann Glas. Fliegt er direkt an die Wand gegenüber, ist er aus.', 'Aufschlag hast du zwei. Wer das Netz berührt oder vom Ball getroffen wird, verliert den Punkt.', 'Gezählt wird 15, 30, 40, Spiel. Nach dem ersten, dritten, fünften Spiel wechselt ihr die Seite.'] },
  { id: 'punkt', t: 'Ein ganzer Punkt', s: 'Jetzt alles zusammen. Du schlägst auf, dann läuft der Ballwechsel.', g: null, ziel: 1, frei: true },
];
/** Finger, der die Geste vormacht */
const finger = (h, g, taste, spiegel) => h('div', { class: 'geste ' + (g === 'laufen' ? 'li' : 're') + (spiegel ? ' spiegel' : ''), 'data-g': g, 'aria-hidden': 'true' }, h('div', { class: 'gf' }, h('u', {}), h('i', {})), h('span', { class: 'hand' }, { laufen: 'Ziehen', tippen: 'Tippen', halten: 'Halten', seite: 'Zur Seite ziehen', hoch: 'Hoch wischen', runter: 'Runter wischen', runterhalten: 'Runter und halten' }[g]), h('span', { class: 'taste' }, taste));

export function baueTutorial({ m, ich, tr, el, h, spiegel, klick, ton, fertig, raus }) {
  let nr = -1, U = null, stand = 0, phase = 'warte', T = 0, hit = null, bew = null, zu = null, aus = false, versuche = 0, drin = null, schluss = 0; const O = { schritt: m.schritt, akteur: m.akteurSchritt, punkt: m.punkt, fehler: m.fehler, let: m.letFest, koerper: m.koerper };
  const S = () => seite(0), X = () => SD; // eigene Hälfte, rechts im Bild
  // ---------- Karte
  const balken = h('div', { class: 'lbalken', role: 'progressbar', 'aria-label': 'Fortschritt', 'aria-valuemin': '1', 'aria-valuemax': UEBUNG.length }, UEBUNG.map(() => h('i', {}))), titel = h('h1', {}), text = h('p', {}), liste = h('ul', {}), melde = h('p', { class: 'lmeld', role: 'status' }), punkte = h('span', { class: 'lpunkte' }), nxt = h('button', { class: 'knopf k', an: () => { klick('ui_waehlen'); weiter(); } }), zur = h('button', { class: 'knopf k lzur', 'aria-label': 'Eine Übung zurück', an: () => { klick('ui_reiter'); los(nr - 1); } }, 'Zurück');
  const karte = h('section', { class: 'lern', 'aria-label': 'Tutorial' }, h('div', { class: 'lkopf' }, balken, h('button', { class: 'knopf k', an: () => { klick('ui_waehlen'); raus(); } }, 'Überspringen')), h('div', { class: 'lzeile' }, titel, punkte), text, liste, h('div', { class: 'lfuss' }, melde, zur, nxt)); let geste = null;
  /* Auf der Karte wird nicht gelaufen und nicht geschlagen; Knöpfe gehen schon beim Auflegen, auch wenn der andere Daumen am Joystick liegt */ karte.addEventListener('pointerdown', (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (b && el.querySelector('.stick.an, .schlag.an')) { e.preventDefault(); b.click(); } });
  el.append(karte);
  const sag = (t, art = '') => { melde.textContent = t || ''; melde.dataset.art = art; if (t) { melde.style.animation = 'none'; void melde.offsetWidth; melde.style.animation = ''; } };
  const zeigePunkte = () => { punkte.replaceChildren(...(U.info || U.frei ? [] : Array.from({ length: U.ziel }, (_, i) => h('i', { class: i < stand ? 'an' : '' })))); punkte.setAttribute('aria-label', U.ziel ? stand + ' von ' + U.ziel : ''); };
  function los(n) {
    if (aus) return; if (n >= UEBUNG.length) { ende(); return; } nr = max(0, n); U = UEBUNG[nr]; stand = 0; versuche = 0; schluss = 0; hit = bew = drin = null; phase = 'warte'; T = 0; m.zeig = null; titel.textContent = U.t; text.textContent = U.s || ''; text.hidden = !U.s; liste.hidden = !U.info; liste.replaceChildren(...(U.info || []).map((t) => h('li', {}, t))); zeigePunkte(); sag(''); nxt.textContent = U.info ? 'Weiter' : 'Auslassen'; nxt.classList.toggle('hell', !!U.info); zur.hidden = !nr; [...balken.children].forEach((b, i) => { b.className = i < nr ? 'an' : i === nr ? 'jetzt' : ''; }); balken.setAttribute('aria-valuenow', nr + 1);
    geste?.remove(); geste = U.g ? finger(h, U.g, U.taste, spiegel()) : null; if (geste) el.append(geste); frei(!!U.frei); ruhe(); if (U.wege) phase = 'weg'; else if (U.auf || U.frei) aufschlag(); else if (U.info) phase = 'info';
  }
  const weiter = () => los(nr + 1);
  function ende() { if (aus) return; stop(); /* erst nach dem laufenden Bild abbauen */ setTimeout(fertig, 0); }
  /** eine Übung geschafft oder noch nicht */
  function gut(t) { stand++; versuche = 0; zeigePunkte(); const o = typeof U.gut === 'function' ? U.gut(hit || {}) : U.gut; sag(t || o || ['Super!', 'Sehr gut!', 'Stark!'][(Math.random() * 3) | 0], 'gut'); ton.fx('perfekt'); if (stand >= U.ziel) { phase = 'geschafft'; T = 0; } }
  const schlecht = (t) => { versuche++; sag(t, 'nein'); };
  // ---------- Platz
  const ruhe = () => { m.zu = 'uebung'; m.ball.tot = true; m.draussen = false; m.offen = null; m.laeufer[0] = m.laeufer[1] = null; for (const a of m.a) { a.treff = null; a.schlag = null; a.nach = 0; a.geh = null; a.gw = null; if (a === tr) a.vx = a.vz = 0; a.halt = false; a.knopf = null; } };
  const wo = (x, z) => ({ x: x * X(), z: z * S() });
  /** im freien Punkt gelten wieder alle normalen Regeln */
  function frei(an) { if (an) { for (const k of ['punkt', 'fehler', 'letFest', 'koerper']) delete m[k]; m.pkt = [0, 0]; m.sp = [0, 0]; return; }
    m.koerper = () => {}; m.punkt = (team, grund) => { if (m.live && !bew) bew = { team, grund, n: m.n }; }; m.fehler = (gr) => { if (m.live && !bew) bew = { team: 1, grund: gr, n: m.n, auf: true }; }; m.letFest = () => { if (m.live && !bew) bew = { let: true, n: m.n }; }; }
  function aufschlag() { phase = 'auf'; hit = bew = drin = null; m.ball.tot = true; m.aufTeam = 0; m.dreher = [0, 0]; m.links = false; m.versuch = 0; m.zweiter = false; m.pkt = [0, 0]; for (const a of m.a) { a.schlag = null; a.geh = null; } m.warteT = 0; m.aufbau(false); }
  /** Zuspiel: Die Trainerin lässt den Ball aufspringen und spielt ihn weich herüber */
  function wirf() {
    const s0 = -S(), p = U.p, b = m.ball, H = tr.hand || 1, x = tr.x + s0 * 0.74 * H, z = tr.z - s0 * 0.34; zu = { x, z, n0: m.n, n: m.n + 44, p }; hit = bew = null; phase = 'wurf'; b.tot = false; b.raus = false; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
    const f0 = s0 > 0 ? PI : 0; tr.schlag = { art: 'grund', k: 'a', seit: 1, i: 0, start: m.n, druck: m.n, n: zu.n, x, y: 0.8, z, sx: tr.x, sz: tr.z, zx: 0, zy: 0, zn: -99, rot: f0 - 0.62 * H, wand: 0, p: 0 }; m.melde('aushol', { a: tr, s: tr.schlag }); ballInHand();
  }
  function ballInHand() { const b = m.ball, u = clamp((m.n - zu.n0) / (zu.n - zu.n0)); b.x = zu.x; b.z = zu.z; b.y = u < 0.5 ? 1.15 - 1.11 * (u / 0.5) ** 2 : 0.04 + 0.76 * (1 - (1 - (u - 0.5) / 0.5) ** 2); }
  function abspiel() {
    const b = m.ball, p = zu.p, q = wo(clamp(ich.x * X() * 0.5 + rnd(-0.5, 0.5), -1.3, 1.3), p.z), s = tr.schlag; b.x = zu.x; b.y = 0.8; b.z = zu.z; const v = loese(b, q.x, q.z, p.T, { top: p.hoch ? 0 : 40 }, p.hoch ? 1.2 : 0.3); Object.assign(b, { vx: v.vx, vy: v.vy, vz: v.vz, wx: v.wx, wy: v.wy, wz: v.wz, s: (Math.random() * 4294967296) >>> 0 }); m.runde(b);
    m.zu = 'ballwechsel'; m.t = 0; m.schlaege = 2; const vr = hypot(b.vx, b.vy, b.vz); m.letzterArt = { k: 'drive', art: 'grund', tempo: vr, perfekt: false, seit: 1, y: b.y, z: b.z }; m.geschlagen(tr); m.aufschlagLaeuft = false; m.schlaege = 3; tr.schlag = null; tr.nach = 0; m.melde('schlag', { a: tr, s, k: 'drive', p: 0.2, perfekt: false, tempo: vr, hitze: 0, e: 0 }); phase = 'ball'; if (U.id !== 'schlagen' && !versuche && !stand) sag('');
  }
  /** Ball ist entschieden: bewerten und bald den nächsten spielen */
  function wertung() {
    const w = bew; bew = null; phase = 'pause'; T = 0; if (U.auf) { if (w.let) schlecht('Netzkante, das zählt nicht. Gleich noch einmal.'); else if (w.gut) gut('Guter Aufschlag!'); else schlecht(WARUM[w.grund] || (w.grund === 'Gitter nach Aufsprung' ? 'Er sprang ans Gitter. Etwas mehr zur Mitte.' : 'Knapp daneben. Er muss schräg gegenüber ins Feld.')); return; }
    if (!hit) { schlecht(U.p.hoch ? 'Vorbei. Wisch nach unten, sobald der Ball über dir ist.' : versuche ? 'Vorbei. Du darfst ruhig früher drücken.' : 'Vorbei. Gleich kommt der nächste.'); return; } if (!w.gut) { schlecht(WARUM[w.grund] || 'Nicht im Feld. Gleich noch einmal.'); return; } if (U.ok(hit, w.l, stand)) gut(); else schlecht(typeof U.nein === 'function' ? U.nein(stand) : U.nein || 'Fast. Noch einmal.');
  }
  // ---------- jeder Schritt des Spielkerns
  const lerne = () => {
    T += DT; if (schluss > 0 && (schluss -= DT) <= 0) { ende(); return; } if (drin && m.n - drin.n > 16) { if (!bew && phase === 'auf') bew = { ...drin.b, n: m.n }; drin = null; } const e = ich.e; m.zeig = null; if (m.zu === 'aufschlag' && m.auf === ich) m.t = min(m.t, 10); if (U.wege) {
      const [wx, wz] = U.wege[min(stand, U.wege.length - 1)], q = wx === 'aus' ? wo(-(HX + 1.25), wz) : wo(wx, wz); if (phase === 'weg') { m.zeig = { x: q.x, z: q.z, k: 1.15 }; if (hypot(ich.x - q.x, ich.z - q.z) < 0.75) gut(U.id === 'draussen' && !stand ? 'Gut, jetzt wieder hinein!' : undefined); } }
    if (U.zeig && phase !== 'geschafft') { const [x, z] = U.zeig(stand); const q = wo(x, z); m.zeig = { x: q.x, z: q.z, k: 1.5 }; }
    if (phase === 'geschafft' && T > 1.5 && !(m.live && !m.ball.tot && T < 3)) { weiter(); return; } if (phase === 'pause' && T > (stand ? 1.2 : 1.7)) { if (U.auf) aufschlag(); else { ruhe(); phase = 'warte'; T = 0; } }
    if (U.p && m.zu === 'uebung' && (phase === 'warte')) { /* zurück auf einen guten Platz, wenn man nicht selbst läuft */ const P0 = U.platz || [0, 6.2], q = wo(...P0), d = hypot(q.x - ich.x, q.z - ich.z); if (ich.innen !== false && hypot(e.x, e.y) < 0.2 && d > 0.25) { const w = min(0.75, d); e.x = (q.x - ich.x) / d * w; e.y = (q.z - ich.z) / d * w; } if (T > (nr && !stand && !versuche ? 1.8 : 0.7) && (d < 1.4 || T > 4.5) && ich.innen !== false) wirf(); }
    if (phase === 'wurf') { ballInHand(); if (m.n >= zu.n) abspiel(); }
  };
  m.schritt = function () { if (!aus) lerne(); O.schritt.call(this); if (!aus && bew && !U.frei && m.n - bew.n > 1 && (phase === 'ball' || phase === 'auf')) wertung(); if (m.zu === 'ballwechsel' && phase === 'pause' && T > 1.0) { m.ball.tot = true; m.zu = 'uebung'; } };
  m.akteurSchritt = function (a) {
    if (a !== tr || U?.frei || m.zu === 'vorbereitung' || m.zu === 'aufschlag') return O.akteur.call(this, a);
    /* Trainerin: steht auf ihrem Platz und spielt zu; beim Lob kommt sie ans Netz */ const q = wo(0, U?.vorn ? -3.2 : -6.6), dx = q.x - a.x, dz = q.z - a.z, d = hypot(dx, dz), v = a.schlag ? 0 : min(2.6, d * 2.2), k = 1 - Math.exp(-7 * DT); a.vx += ((d > 0.03 ? dx / d * v : 0) - a.vx) * k; a.vz += ((d > 0.03 ? dz / d * v : 0) - a.vz) * k; a.x += a.vx * DT; a.z += a.vz * DT; const f0 = seite(1) > 0 ? PI : 0, soll = a.schlag ? a.schlag.rot : f0; let w = (soll - a.rot) % (2 * PI); if (w > PI) w -= 2 * PI; if (w < -PI) w += 2 * PI; a.rot += w * (1 - Math.exp(-9 * DT)); a.treff = null;
  };
  /** Ereignisse aus dem Spiel */
  function ereignis(art, d) {
    if (aus || !U) return; if (art === 'schlag' && d.a === ich) { hit = { k: d.k, p: d.p, perfekt: d.perfekt, lad: d.s?.lad || 0, gl: !!d.s?.gl || d.k === 'wand', n: m.n }; bew = null; }
    else if (art === 'boden' && hit && !bew && !U.frei && (phase === 'ball' || phase === 'auf') && m.schlagTeam === 0 && d.z * S() < 0 && !m.ball.raus) { const l = { x: d.x * X(), z: -d.z * S() }; bew = { gut: true, l, n: m.n }; if (U.auf) { /* erst sehen, ob ein Fehler gemeldet wird */ drin = { b: bew, n: m.n }; bew = null; } }
    else if (art === 'luft' && d.a === ich) sag('Zu früh geschlagen.', 'nein'); else if (art === 'punkt' && U.frei) { phase = 'frei'; sag(d.team === 0 ? 'Punkt für dich!' : 'Punkt für ' + (tr.name || 'die andere Seite') + '. Macht nichts.', d.team === 0 ? 'gut' : ''); schluss = 2.6; }
    else if (art === 'fehler' && U.frei) sag('Aufschlag daneben, du hast noch einen zweiten.');
  }
  function stop() { if (aus) return; aus = true; m.zeig = null; karte.remove(); geste?.remove(); }
  tr.st = 0.22; frei(false); los(0); return { ereignis, stop, los, weiter, get nr() { return nr; }, get phase() { return phase; }, get stand() { return stand; }, get U() { return U; }, get hit() { return hit; } };
}
