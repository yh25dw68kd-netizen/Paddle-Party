// 3D-Bühne: Stadion, Figuren, Ball, Kamera hinter dem eigenen Spieler, Effekte und Ton. Regeln stehen in match.js
import { THREE, clamp, lerp, damp, ss } from '../kern/js/kern.js';
import { createGfx } from '../kern/js/gfx.js';
import { figur } from './aussehen.js'; import { Match, akteur, seite, leerE } from './match.js';
import { Spielfigur, ladeHaende } from './figuren.js';
import { baueWelt, baueBall, ORTE } from './welt.js';
const { sin, cos, PI, abs, hypot, max, min, random, atan2 } = Math;
const aus = (l) => l[(random() * l.length) | 0], wk = (a, b) => { const d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export const FARBEN = { ich: '#d9f04a', wir: '#fffaf0', die: '#ff7a5c' };
export const WORT = { drive: '', volley: 'Volley', ueberkopf: 'Überkopf', lob: 'Lob', slice: 'Slice', bandeja: 'Bandeja', wand: 'Übers Glas', stopp: 'Stopp', angriff: 'Volldampf', smash: 'Smash', kick: 'Smash über die Wand', rettung: 'Von draußen!' };

export async function baueBuehne(canvas, ton, melde) {
  const G = await createGfx(canvas, (v) => melde(0.05 + v * 0.35));
  const [W] = await Promise.all([baueWelt({ G }, (v) => melde(0.4 + v * 0.5)), ladeHaende()]);
  const app = { G }, B = baueBall(app), T = G.teile, C = new THREE.Color();
  let hb = 5, m = null, A = [], ich = null, demo = true, hooks = {}, rest = 0, stopp = 0, einT = 0, jubelT = 0, spann = 0, hochformat = true; const prev = { x: 0, y: 0, z: 0 }, bo = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0 };
  // ---------- Zeichen am Boden: Ring mit Zeitring unter dem eigenen Spieler, Zielpunkt beim Schlag
  const zeichen = (gr, frag) => { const g = new THREE.PlaneGeometry(gr, gr); g.rotateX(-PI / 2); const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { f: { value: new THREE.Color() }, k: { value: 1 }, p: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 f; uniform float k,p,t; void main(){ float r=length(u),w=fwidth(r)+.004,a=0.; vec3 c=f; ' + frag + ' if(a<.01) discard; gl_FragColor=vec4(c*1.25,a*k); }' })); q.renderOrder = 1; q.visible = false; G.scene.add(q); return q; };
  const ring = zeichen(3.2, 'float r0=r; r*=2.; w*=2.; float an=atan(u.x,-u.y)/6.2832+.5; a=smoothstep(.075+w,.075-w,abs(r-.80))*.9; float l=step(an,p)*step(.001,p); a=max(a,smoothstep(.12+w,.12-w,abs(r-.80))*l); c=mix(f,vec3(1.,1.,.92)*1.25,l*.75); a=max(a,smoothstep(.72,.0,r)*.22); if(t>0.&&t<1.){ float zr=.80+t*1.1; float q=smoothstep(.07+w,.07-w,abs(r-zr))*smoothstep(1.,.75,t); float gut=step(t,.25); if(q>a){ c=mix(vec3(1.),vec3(.85,1.,.29)*1.2,gut); a=max(a,q*(.75+.25*gut)); } }');
  const punktZ = zeichen(1.5, 'float an=atan(u.x,u.y)+t*1.4; float s=step(.42,abs(fract(an/6.2832*4.)-.5)*2.); a=smoothstep(.09+w,.09-w,abs(r-.72))*s; a=max(a,smoothstep(.16+w,.16-w,r)); ');
  const wegZ = zeichen(1.5, 'float z=fract(t*1.6); a=smoothstep(.10+w,.10-w,abs(r-.3-z*.6))*(1.-z); a=max(a,smoothstep(.2+w,.2-w,r)); ');
  // ---------- Figuren
  const schl = []; const holSchlaeger = (i) => { if (!schl[i]) { const o = W.M.neu('schlaeger'); o.traverse((q) => { if (q.isMesh) { q.frustumCulled = false; if (abs(q.material.roughness - 0.33) < 0.02) { const mm = q.material.clone(); mm.onBeforeCompile = q.material.onBeforeCompile; mm.customProgramCacheKey = q.material.customProgramCacheKey; q.material = o.userData.fl = mm; } } }); G.scene.add(o); schl[i] = o; } schl[i].visible = true; return schl[i]; };
  const schiri = G.fig[13]; schiri.kleide({ haut: 1, haar: 5, frisur: 'h_kranz', bart: 'b_schnauz', kopf: 'kn_alt', lang: true, oben: '#24465a', oben2: '#d9f04a', muster: 0, kragen: '#d9f04a', hose: '#e9e0cc', stutzen: '#24465a', schuhe: '#3b2a20', nummer: '', bauch: 1.1 }); schiri.sichtbar(true);
  const kleid = (o, f) => ({ ...figur(o.look), oben: o.team ? '#d8492f' : '#eceae4', oben2: o.team ? '#f0e9df' : '#1b5f8c', muster: o.team ? 0 : 6, kragen: o.team ? '#1d1a20' : '#1b5f8c', hose: o.team ? '#1d1a20' : '#152534', stutzen: '#e9e7e1', stutzen2: o.team ? '#d8492f' : '#1b5f8c', schuhe: o.team ? '#26282d' : '#dedcd6', nummer: '' });
  function setzeA(o, i) { const a = akteur(o), f = o.ich ? FARBEN.ich : o.team ? FARBEN.die : FARBEN.wir; a.farbe = f; a.ich = !!o.ich; a.id = o.id; a.look = o.look; const fig = G.fig[i]; fig.kleide(kleid(o, f)); fig.sichtbar(true); fig.reset(); a.fig = fig; a.sf = new Spielfigur(fig, holSchlaeger(i), a.li); a.sf.sch.userData.fl?.color.set(f).lerp(C.set('#ffffff'), 0.1); Object.assign(a, { px: 0, pz: 0, prot: 0, act: null, wort: '', wortT: 0, quT: 0 }); return a; }
  const leer = () => { for (let i = 0; i < 4; i++) G.fig[i].sichtbar(false); for (const s of schl) if (s) s.visible = false; ring.visible = punktZ.visible = wegZ.visible = false; B.landung(null); T.leer(); };
  /** Partie aufstellen. o: {spieler:[{id,name,look,li,team,ki,st,fern,ich}], spiele, einzel, hilfe, fuehrt, ort, start} */
  function starte(o, h = {}) {
    pf = null; leer(); hooks = h; demo = !!o.demo; A = o.spieler.map(setzeA); ich = A.find((a) => a.ich) || null; m = null; W.setzeCourt(A.length === 2 ? 3 : 5); const bq = A.length === 2 ? 0.6 : 1; hb = 5 * bq; const M = new Match({ akteure: A, spiele: o.spiele || 2, saetze: o.saetze || 1, tb: !!o.tb, zaehl: o.zaehl | 0, einzel: A.length === 2, hilfe: o.hilfe ?? 1, fuehrt: o.fuehrt !== false, warteFern: o.warteFern ?? 20, start: o.start, melde: (art, d) => { if (!m) return; hooks.vor?.(art, d); HO[art]?.(d); hooks.ereignis?.(art, d); } }); m = M; for (const a of A) { a.px = a.x; a.pz = a.z; a.prot = a.rot; a.px0 = null; }
    B.leer(); rest = 0; stopp = 0; einT = demo ? 0 : 1.9; jubelT = demo ? 0 : 1.4; const ort = ORTE[o.ort] ? o.ort : aus(Object.keys(ORTE)); W.setzeOrt(ort); W.nah(false); W.duenn(true); if (!demo) { ton.fx('jubel', { vol: 0.7 }); } schnitt = !demo; return m;
  }
  const merke = () => { for (const a of A) { a.px0 = a.x; a.pz0 = a.z; a.pr0 = a.rot; } prev.x = m.ball.x; prev.y = m.ball.y; prev.z = m.ball.z; };
  function einSchritt() { merke(); m.schritt(); }
  // ---------- Kamera: immer hinter dem eigenen Spieler, Feld oben im Bild, unten Platz für die Daumen
  const kp = new THREE.Vector3(), kl = new THREE.Vector3(); let schnitt = true, kf = 50, KX = 0, KZ = 8, KB = 0, orb = 0; const VZ = new THREE.Vector3();
  function kamera(dt) {
    const w = G.breite(), h = G.hoehe(), asp = w / h; hochformat = asp < 0.9; let p, l, f;
    if (demo || !ich) { orb += dt * 0.05; const q = 0.35 * sin(orb), r = hochformat ? 25 : 20; p = [sin(q) * r, hochformat ? 9.5 : 6.5, cos(q) * r]; l = hochformat ? [0, -3.2, 0] : [0, 0.5, -1]; f = hochformat ? 46 : 38; }
    else {
      const dr = ich.innen === false; KX = damp(KX, ich.px, dr ? 4 : 3.2, dt); KZ = damp(KZ, ich.pz, 2.4, dt); KB = damp(KB, bo.x, 2.2, dt); const vor = clamp((9 - KZ) / 9);
      if (hochformat) { // Breite des Feldes bestimmt den Abstand
        const eng = clamp((0.62 - asp) / 0.2), sc = hb < 4; if (sc) { p = [KX * 0.3 + KB * 0.06, 9.4 + eng * 1.5, 18.6 + eng * 2.2 - vor * 1.8]; l = [KX * 0.22 + KB * 0.07, 0, 2.3 - vor * 1.6]; f = 52; } else { p = [KX * 0.40 + KB * 0.05, 10.6 + eng * 1.8, 21.2 + eng * 3.6 - vor * 1.8]; l = [KX * 0.32 + KB * 0.06, 0, 2.6 - vor * 1.7]; f = 52 + eng * 2; } const oben = clamp((bo.y - 3.5) * 0.35, 0, 2.2); l[1] += oben * 0.5; if (dr) { p[0] = KX * 0.8; p[2] += 1.2; l[0] = KX * 0.72; }
      } else { p = [KX * 0.6 + KB * 0.08, 5.0, KZ + 7.6 - vor * 0.5]; l = [KX * 0.34 + KB * 0.28, 0.5 + clamp((bo.y - 2.6) * 0.2, 0, 1), KZ * 0.32 - 3.4]; f = 50; if (dr) { p[1] += 1.2; } }
      if (einT > 0) { einT -= dt; const e = ss(1.9, 0, einT), k = 1 - e; p = [p[0] + 9 * k, p[1] + 5 * k, p[2] + 9 * k]; f = f - 8 * k; }
    }
    if (schnitt) { kp.set(...p); kl.set(...l); kf = f; schnitt = false; } else { const k = 1 - Math.exp(-7 * dt); kp.lerp(VZ.set(...p), k); kl.lerp(VZ.set(...l), k); kf += (f - kf) * k; }
    G.kam.setze(kp, kl, kf, true); { const z = hypot(kp.z + 12, kp.y - 1); G.nach.uC.fern.value.set(z, z + 17, 0.72); } G.fokus.x = 0; G.fokus.z = demo ? 0 : 1; G.fokus.r = 13.5; ton.hoerer(G.cam, kl, demo ? 26 : 17);
  }
  // ---------- Ballanzeige: Schläge von anderen Geräten kommen etwas später an. Bis dahin klebt der Ball am Schläger, danach holt er auf seiner echten Bahn auf
  function ballBild(dt, u) {
    const b = m.ball, jetzt = m.n - 1 + u; m.lag = m.lag > 0.05 ? m.lag * Math.exp(-5.5 * dt) : 0; let t = jetzt - m.lag, w = null; for (const a of A) if (a.fern && a.schlag && m.live && a.team !== m.schlagTeam && a.schlag.n <= jetzt && a.schlag.n > m.schlagN && jetzt - a.schlag.n < 26) w = a.schlag.n; if (w != null) { t = min(t, w); m.wart = jetzt - w; } else m.wart = 0;
    const k = t - m.bahnN; if ((m.lag > 0 || w != null) && m.zu === 'ballwechsel' && k >= 0 && k < m.bahn.n - 1) { const i = k | 0, q = k - i, f = m.bahn.f, o = i * 6; bo.x = lerp(f[o], f[o + 6], q); bo.y = lerp(f[o + 1], f[o + 7], q); bo.z = lerp(f[o + 2], f[o + 8], q); bo.vx = f[o + 3]; bo.vy = f[o + 4]; bo.vz = f[o + 5]; return t; }
    const weit = hypot(b.x - prev.x, b.y - prev.y, b.z - prev.z) > 2; bo.x = weit ? b.x : lerp(prev.x, b.x, u); bo.y = weit ? b.y : lerp(prev.y, b.y, u); bo.z = weit ? b.z : lerp(prev.z, b.z, u); bo.vx = b.vx; bo.vy = b.vy; bo.vz = b.vz; return jetzt;
  }
  const vorbereitung = (a, dt) => { const v = (a.vb ||= { w: 0, seit: 1, hoch: false }), t = m.live && m.laeufer[a.team] === a && !a.schlag && a.treff && a.treff.art !== 'hecht' && m.n - m.schlagN > 8 ? a.treff : null, r = t ? (t.n - m.n) / 60 : 9, ziel = t && r < 1.0 && r > 0 ? ss(1.0, 0.45, r) * 0.85 : 0; if (t && ziel > 0 && (v.w < 0.12 || (v.seit === t.seit && v.hoch === (t.art === 'kopf')))) { v.seit = t.seit; v.hoch = t.art === 'kopf'; v.w += (ziel - v.w) * (1 - Math.exp(-9 * dt)); } else v.w *= Math.exp(-10 * dt); return v; };
  function figuren(dt, u) {
    const b = m.ball, tb = ballBild(dt, u), jetzt = m.n - 1 + u, frei = m.zu === 'punkt' || m.zu === 'vorbereitung';
    for (const a of A) {
      const x0 = a.px0 ?? a.x, z0 = a.pz0 ?? a.z, sp = hypot(a.x - x0, a.z - z0) > 1; a.px = sp ? a.x : lerp(x0, a.x, u); a.pz = sp ? a.z : lerp(z0, a.z, u); a.prot = a.pr0 == null ? a.rot : a.pr0 + wk(a.pr0, a.rot) * u; const auf = m.zu === 'aufschlag' && a === m.auf; let halt = null, ballHand = null, act = a.act; if (act) { act.t += dt; if (act.t > act.dur) act = a.act = null; }
      if (auf && !a.schlag) { halt = 'mbTipp'; const w = ss(0.55, 0.8, bo.y); if (w > 0) ballHand = { x: bo.x, y: bo.y + 0.045, z: bo.z, w }; } const v = hypot(a.vx, a.vz), dv = hypot(a.vx - (a.vx1 ?? a.vx), a.vz - (a.vz1 ?? a.vz)) / max(dt, 0.004); a.vx1 = a.vx; a.vz1 = a.vz; if (!demo && (a.quT -= dt) < 0 && dv > 21 && v > 1.6 && !a.fern) { a.quT = 0.32 + random() * 0.4; ton.fx('schuh', { x: a.x, z: a.z, vol: 0.7 + v * 0.08 }); if (v > 3) T.staub(a.x, 0, a.z, 2, 0.5, { farbe: '#d9c79c', gr: 0.22, le: 0.45, hoch: 0.4 }); }
      const wohin = a.schau || (b.tot ? { x: 0, y: 1.3, z: 0 } : { x: bo.x, y: clamp(bo.y, 0.2, 4), z: bo.z }); a.sf.update(dt, { x: a.px, z: a.pz, rot: a.prot, vx: a.vx, vz: a.vz, boden: 0, jetzt: a.fern ? min(jetzt, a.sf.an ? max(tb, a.sf.an.n - 40) : jetzt) : jetzt, team: a.team, haltung: halt, act: a.sf.an ? null : act, blick: wohin, bereit: frei ? 0.1 : a.team === m.schlagTeam ? 0.55 : 0.9, ballHand, muede: 0, vorb: vorbereitung(a, dt) }); if (a.wortT > 0) a.wortT -= dt;
    }
    const sicht = !b.tot; B.setze(bo.x, bo.y, bo.z, bo.vx, bo.vy, bo.vz, b.wx, b.wy, b.wz, dt, sicht, 0); const l = m.live && !m.boden ? m.bahn.land : m.live && m.draussen ? m.bahn.land2 : null; B.landung(l && l.i + m.bahnN > m.n ? l : null, l ? (l.i + m.bahnN - m.n - u) / 60 : 0, l ? min(1.2, l.i / 60) : 1, m.draussen ? '#ffb36a' : '#fff6d8'); W.blick.set(bo.x, sicht ? bo.y : 1, sicht ? bo.z : 0);
    schiri.update(dt, { x: -9.9, z: 0, rot: PI / 2, vx: 0, vz: 0, boden: 1.40, haltung: 'sitzen', act: null, blick: { x: bo.x, y: bo.y, z: bo.z }, frei: true });
  }
  function boden() {
    const a = ich; ring.visible = !!a && !demo; punktZ.visible = wegZ.visible = false; if (!a || demo) return; const s = a.schlag, an = s && s.n > m.n; ring.position.set(a.px, 0.018, a.pz); ring.material.uniforms.f.value.set(FARBEN.ich); ring.material.uniforms.t.value = an ? min(0.99, (s.n - m.n) / 44) : 0; const dr = an ? s.druck : a.kn, lad = a.halt || an; ring.material.uniforms.p.value = lad ? clamp(((a.halt ? m.n : max(a.klos, dr + 4)) - dr) / 43, 0.04, 1) : 0;
    if (an || a.halt) { let q; if (an && s.art === 'aufschlag') q = { x: clamp((m.boxX * 2.4 + a.ziel.x * 1.9) * hb / 5, min(m.boxX * 0.12 * hb, m.boxX * (hb - 0.65)), max(m.boxX * 0.12 * hb, m.boxX * (hb - 0.65))), z: -5.5 }; else if (abs(a.ziel.x) > 0.25 || (an && a.knopf !== 'a')) q = { x: abs(a.ziel.x) > 0.25 ? lerp(0, Math.sign(a.ziel.x) * (hb > 4 ? 3.9 : 2.15), clamp((abs(a.ziel.x) - 0.2) / 0.65)) : 0, z: a.knopf === 'b' ? -8.5 : a.knopf === 'y' ? -4.6 : -7.2 }; if (q) { punktZ.visible = true; punktZ.position.set(q.x, 0.02, q.z); punktZ.material.uniforms.f.value.set(FARBEN.ich); punktZ.material.uniforms.t.value = W.zeit; punktZ.material.uniforms.k.value = 0.95; } }
    const t = a.treff; if (m.live && t?.raus && !an) { wegZ.visible = true; wegZ.position.set(t.sx, 0.02, t.sz); wegZ.material.uniforms.f.value.set('#ffb36a'); wegZ.material.uniforms.t.value = W.zeit; }
  }
  // ---------- Ereignisse: Animation, Klang, Teilchen
  const laut = () => !demo;
  const HO = {
    aushol({ a, s }) { a.sf.hole(s, m.n); a.act = null; if (laut() && s.art === 'kopf' && s.k === 'y') ton.fx('schwung_s', { x: a.x, z: a.z, delay: max(0, (s.n - m.n) / 60 - 0.12), vol: 0.8 }); },
    schlag({ a, s, k, p, perfekt, tempo, fern }) {
      if (fern && !a.sf.an && s) a.sf.hole({ ...s, n: m.n + 2 }, m.n); const an = a.sf.an, b = m.ball; if (an) { an.kraft = clamp(0.35 + p * 0.65); an.dx = b.vx; an.dz = b.vz; } for (const o of A) if (o.team !== a.team) o.sf.split = 1; if (!laut()) return; const q = { x: b.x, y: b.y, z: b.z }, hart = k === 'smash' || k === 'kick';
      ton.fx(hart ? 'smash' : k === 'lob' || k === 'stopp' ? 'sanft' : k === 'slice' || k === 'bandeja' ? 'slice' : tempo > 19.5 ? 'hart' : 'schlag', { ...q, staerke: clamp((tempo - 6) / 22) }); if (tempo > 17 && !hart) ton.fx('schwung', { ...q, vol: 0.5 }); if (perfekt) T.ring(b.x, b.y, b.z, a.farbe, 0.9, 0.24); if (k !== 'aufschlag') { a.wort = (perfekt ? 'Perfekt' + (WORT[k] ? ': ' : '') : '') + (WORT[k] || ''); a.wortT = a.wort ? 0.95 : 0; }
      if (perfekt) { T.funken(b.x, b.y, b.z, 9, { tempo: 3.2, farbe: [a.farbe, '#fffbe0'], gr: 0.12 }); if (a.ich) ton.fx('perfekt', q); } if (hart) { if (!hooks.online) stopp = 0.05; G.wackel(0.38); T.funken(b.x, b.y, b.z, 14, { tempo: 5, farbe: '#fff3b0', gr: 0.14 }); ton.fx('steigt', { vol: 0.8 }); } else if (tempo > 21) G.wackel(0.14); if (s?.art === 'hecht') ton.fx('jubel', { vol: 0.5 }); if (k === 'rettung') { ton.fx('jubel_gross', { vol: 0.7 }); jubelT = 1.5; } if (m.schlaege === 12 || m.schlaege === 20 || m.schlaege === 30) { ton.fx('steigt'); W.cu.welle.value = -0.1; }
    },
    hecht({ a }) { if (laut()) { ton.fx('rutsch', { x: a.x, z: a.z, delay: 0.24 }); } },
    luft({ a }) { const b = m.ball, S = seite(a.team), an = a.sf.an; if (laut()) ton.fx('schwung', { x: a.x, z: a.z }); if (an && an.tau > -0.12) return; a.sf.hole({ art: 'grund', seit: 1, k: 'a', n: m.n + 9, x: a.x + 0.62 * S, y: 0.95, z: a.z - 0.42 * S }, m.n); },
    boden({ x, z, s, lebt }) { if (!laut()) return; ton.fx('boden', { x, z, y: 0, staerke: clamp(s / 9) }); if (s > 1.5) { T.staub(x, 0, z, 3 + (s | 0), 0.35 + s * 0.06, { farbe: ['#e3d3aa', '#8fb9c9'], gr: 0.2, le: 0.45, hoch: 0.7 }); if (lebt) T.ring(x, 0.05, z, '#fffbe0', 0.5, 0.2); } },
    glas({ x, y, z, s }) { W.glasTreffer(x, y, z); if (!laut()) return; ton.fx('glaswand', { x, y, z, staerke: clamp(s / 13) }); if (s > 11) G.wackel(0.12); },
    gitter({ x, y, z, s }) { if (laut()) ton.fx('gitter_b', { x, y, z, staerke: clamp(s / 11) }); }, aussen({ x, y, z, s }) { if (laut()) ton.fx('gitter_b', { x, y, z, staerke: clamp(s / 11) }); }, kante({ x, y, z }) { W.netzTreffer(x, y, 5); if (laut()) { ton.fx('kante', { x, y, z }); ton.fx('steigt', { vol: 0.7 }); } }, netz({ x, y, z, s }) { W.netzTreffer(x, y, m.schlagTeam ? s : -s); if (laut()) ton.fx('netz_b', { x, y, z, staerke: clamp(s / 16) }); }, tippen({ a }) { if (laut()) ton.fx('tippen', { x: a.x, z: a.z }); },
    draussen() { if (laut()) { ton.fx('steigt'); } }, let() { if (laut()) ton.fx('raunen', { vol: 0.35 }); }, publikum() { if (laut()) ton.fx('oha', { vol: 0.8 }); }, fehler() { if (laut()) ton.fx('raunen', { vol: 0.5 }); },
    aufbau() { for (const a of A) { a.act = null; a.schau = null; } }, punkt(d) { punkt(d); },
  };
  function punkt(d) {
    const gewinn = A.filter((a) => a.team === d.team), verl = A.filter((a) => a.team !== d.team), smash = d.art?.k === 'smash' || d.art?.k === 'kick', toll = d.gut && (smash || d.n >= 10 || d.grund.startsWith('Raus')); if (laut()) { ton.fx('punkt', { vol: 0.6 }); if (d.gut) ton.fx(toll || d.match ? 'jubel_gross' : 'jubel', { vol: toll ? 0.9 : 0.7 }); else { ton.fx('raunen', { vol: 0.6 }); ton.fx('klatschen', { vol: 0.5, delay: 0.35 }); } if (d.match) { W.cu.welle.value = -0.1; for (let i = 0; i < 5; i++) T.konfetti((random() - 0.5) * 8, 5, 2 + random() * 5, ['#d9f04a', '#fffaf0', '#ff7a5c'], 16); } } jubelT = toll || d.match ? 2.6 : 0.9; W.cu.fan.value[d.team ? 'y' : 'x'] = 0.9;
    for (const a of gewinn) a.act = { n: aus(d.match ? ['jubel1', 'freu0', 'jubel5', 'jubel4'] : toll ? ['mbFaust', 'jubel1', 'freu0'] : ['mbFaust', 'freu1', 'freu2']), t: 0, dur: 2.1 }; for (const a of verl) if (a.liegt <= 0) a.act = { n: aus(['kopfrunter', 'haende_huefte', 'mbAerger']), t: 0, dur: 2.1 };
  }
  // ---------- Figur im Profil: eine Person, Kamera davor
  let pf = null, pfNah = 0, pfZiel = 0, dreh = 0, drehV = 0, haelt = false;
  /** Profilfigur mit dem Finger drehen: dx in Bildpunkten, halten = Finger liegt auf */
  const drehe = (dx, halten) => { haelt = halten; if (dx) { dreh += dx * 0.0105; drehV = drehV * 0.6 + dx * 0.0105 * 60 * 0.4; } else if (halten) drehV = 0; };
  /** Profilfigur umziehen, ohne sie neu aufzustellen; nah = Kopf groß zeigen */
  const anziehen = (look, nah = false) => { pfZiel = nah ? 1 : 0; if (pf) pf.fig.kleide(kleid({ look, team: 0 }, FARBEN.ich)); };
  function profil(look, li) { pfNah = pfZiel = dreh = drehV = 0; haelt = false; leer(); m = null; A = []; ich = null; demo = true; const o = { look, team: 0 }; const fig = G.fig[0]; fig.kleide(kleid(o, FARBEN.ich)); fig.sichtbar(true); fig.reset(); const sf = new Spielfigur(fig, holSchlaeger(0), li); sf.sch.userData.fl?.color.set(FARBEN.ich); pf = { fig, sf, t: 0, act: { n: 'freu2', t: 0, dur: 1.6 } }; W.setzeOrt(W.ort || 'abend'); W.nah(false); W.duenn(true); B.setze(0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01, false); }
  function profilBild(dt) { pf.t += dt; if (pf.act && (pf.act.t += dt) > pf.act.dur) pf.act = null; pf.fig.update(dt, { x: 0, z: 5, rot: 0.10 * sin(pf.t * 0.5), vx: 0, vz: 0, act: pf.act, haltung: null, blick: { x: sin(pf.t * 0.4), y: 1.5, z: 9 } }); if (!haelt) { dreh += drehV * dt; drehV *= Math.exp(-3.2 * dt); } pf.fig.gruppe.rotation.y += dreh; pf.sf.ruhe(dt); const hoch = G.breite() < G.hoehe(), kopf = (pf.fig.groesse || 1.8) - 0.17; pfNah += (pfZiel - pfNah) * (1 - Math.exp(-7 * dt)); const na = pfNah, mi = (p, q) => p.map((x, i) => lerp(x, q[i], na)); G.kam.setze(mi(hoch ? [0.2, 1.3, 13.2] : [1.5, 1.5, 11], hoch ? [0.1, kopf + 0.05, 8.4] : [0.55, kopf + 0.05, 8.2]), mi(hoch ? [0, -0.42, 5] : [1.5, 0.9, 5], hoch ? [0, kopf - 0.47, 5] : [0.55, kopf - 0.06, 5]), lerp(hoch ? 33 : 24, hoch ? 27 : 17, na), true); G.nach.uC.fern.value.set(9.6 - 3 * na, 17 - 5 * na, 0.9); G.fokus.x = 0; G.fokus.z = 5; G.fokus.r = 5; schiri.update(dt, { x: -9.9, z: 0, rot: PI / 2, vx: 0, vz: 0, boden: 1.40, haltung: 'sitzen', act: null, blick: { x: 0, y: 1, z: 5 }, frei: true }); }
  // ---------- Ein Bild
  /** dt Sekunden seit letztem Bild; takt = Zieltakt bei Online-Spielen (gemeinsame Uhr), sonst null; vorSchritt(m, ich) liest die Eingabe */
  function bild(dt, takt, vorSchritt) {
    if (m) {
      let n = 0, u; if (takt == null) { let g = dt; if (stopp > 0) { stopp -= dt; g = dt * 0.05; } rest = min(rest + g, 0.12); while (rest >= 1 / 60 && n < 8) { rest -= 1 / 60; n++; vorSchritt?.(m, ich); einSchritt(); } u = clamp(rest * 60); }
      else { const ziel = Math.floor(takt); const luecke = ziel - m.n; if (luecke > 900 || luecke < -90) m.n = ziel; const hoechst = luecke > 40 ? 900 : 14; /* nach einer Pause alles nachrechnen, sonst liefe der Ball versetzt */ while (m.n < ziel && n < hoechst) { n++; vorSchritt?.(m, ich); einSchritt(); } u = m.n > ziel ? 1 : clamp(takt - ziel); }
      figuren(dt, u); boden();
    }
    jubelT = max(0, jubelT - dt); const L = m?.live ? clamp((m.schlaege - 3) / 14) : 0; spann = damp(spann, L, 1.4, dt); W.laune = demo ? 0.15 : jubelT > 0 ? 0.95 : 0.1 + 0.24 * spann; W.update(dt); ton.schleife('menge', 'gemurmel', demo ? 0.05 : 0.17 + 0.1 * spann); if (pf) profilBild(dt); else kamera(dt); if (dt < 0.2) G.messe(dt); G.render(dt || 1e-5); /* erst messen, dann zeichnen: Ein Wechsel der Auflösung leert das Bild */
  }
  const _p = {}; const P = (x, y, z) => G.projiziere(x, y, z, _p);
  /** Stummes Schauspiel hinter dem Menü */
  function vorspiel(looks = [0, 1, 5, 7], einzel = false) { if (einzel) looks = [looks[0], looks[2]]; starte({ demo: true, spiele: 99, ort: 'abend', spieler: looks.map((look, i) => ({ look, team: i < (einzel ? 1 : 2) ? 0 : 1, ki: true, st: 0.72, name: '' })) }); ton.spannung(0.2); }
  W.dichte(0.62); W.spar(false); melde(0.95);
  return { G, W, starte, vorspiel, profil, anziehen, drehe, bild, projiziere: P, leerE, get m() { return m; }, get A() { return A; }, get ich() { return ich; }, get demo() { return demo; }, ball: bo, anfeuern() { jubelT = 1.2; }, setzeSchnitt() { schnitt = true; } };
}
