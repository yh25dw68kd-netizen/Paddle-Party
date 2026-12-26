// Teilchen: Staub, Rauch, Funken, Splitter, Konfetti, Spritzer, Ringe. Ein Aufruf je Art, alles in zwei Zeichenaufrufen
import * as THREE from '../vendor/three.module.js';
export function createTeile(scene) {
  const N = 1600, p = new Float32Array(N * 3), v = new Float32Array(N * 3), c = new Float32Array(N * 4), g = new Float32Array(N * 4), d = new Float32Array(N * 4); let k = 0, lebt = 0;
  const mk = (blend) => { const ge = new THREE.BufferGeometry(); const A = (n, a, i) => { const x = new THREE.BufferAttribute(a, i); x.setUsage(THREE.DynamicDrawUsage); ge.setAttribute(n, x); return x; }; return { ge, L: [A('position', p, 3), A('farbe', c, 4), A('gr', g, 4)], blend }; };
  const U = { zeit: { value: 0 }, hoehe: { value: 720 }, licht: { value: new THREE.Color(1, 1, 1) } };
  const S = mk(); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 farbe,gr; uniform float hoehe,zeit; varying vec4 vF; varying vec3 vG; void main(){ vF=farbe; vG=vec3(gr.y,gr.z,gr.w); vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; float s=gr.y<=0.?0.:gr.x; gl_PointSize=min(512.,s*hoehe*projectionMatrix[1][1]*.5/max(.1,-q.z)); }',
    fragmentShader: `varying vec4 vF; varying vec3 vG; uniform vec3 licht; uniform float zeit; float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 u=gl_PointCoord*2.-1.; float L=vG.x, art=vG.y, z=vG.z; float a=0.; vec3 f=vF.rgb;
 if(art<.5){ float r=length(u); float n=ns(u*2.2+z*37.)*.6+ns(u*5.+z*11.)*.4; a=smoothstep(1.,.15,r+(.5-n)*.75)*vF.a*min(1.,L*2.2); f*=licht*(.72+.45*smoothstep(.6,-.9,u.y)); gl_FragColor=vec4(f*a,a); }
 else if(art<1.5){ float r=length(u); a=exp(-r*r*4.)*step(r,1.); gl_FragColor=vec4(f*a*4.*min(1.,L*3.),0.); }
 else if(art<2.5){ float w=zeit*(6.+z*9.)+z*40.; float ca=cos(w*.7),sa=sin(w*.7),b=abs(cos(w)); u=mat2(ca,sa,-sa,ca)*u; if(abs(u.x)>.72*b+.1||abs(u.y)>.5) discard; gl_FragColor=vec4(f*(.55+.7*b),1.)*min(1.,L*3.); }
 else if(art<3.5){ float w=z*40.+zeit*(z-.5)*14.; float ca=cos(w),sa=sin(w); u=mat2(ca,sa,-sa,ca)*u; if(max(abs(u.x)*1.1+abs(u.y)*.5,abs(u.y)*1.25)>.72) discard; gl_FragColor=vec4(f*licht*(.6+.5*step(0.,u.x+u.y)),1.)*min(1.,L*4.); }
 else if(art<4.5){ float r=length(u); if(r>1.) discard; vec3 n=vec3(u.x,-u.y,sqrt(1.-r*r)); float h=pow(max(0.,dot(n,normalize(vec3(-.4,.7,.6)))),24.); a=vF.a*min(1.,L*4.); gl_FragColor=vec4((f*(.55+.45*n.y)+h)*a,a); }
 else { float r=length(u); float br=.10+.10*L; a=smoothstep(br,0.,abs(r-.86+br*.3))*L*vF.a; gl_FragColor=vec4(f*a,a*.4); } }` });
  const pts = new THREE.Points(S.ge, m); pts.frustumCulled = false; pts.renderOrder = 8; scene.add(pts); const C = new THREE.Color(), R = () => Math.random() - 0.5;
  // d: Schwerkraft, Luftbremse, Wachstum, Anfangsleben
  const neu = (x, y, z, vx, vy, vz, f, al, gr, le, art, sw = 0, br = 0, wa = 0) => { const i = k++ % N, o = i * 3, q = i * 4; p[o] = x; p[o + 1] = y; p[o + 2] = z; v[o] = vx; v[o + 1] = vy; v[o + 2] = vz; C.set(f); c[q] = C.r; c[q + 1] = C.g; c[q + 2] = C.b; c[q + 3] = al; g[q] = gr; g[q + 1] = 1; g[q + 2] = art; g[q + 3] = Math.random(); d[q] = sw; d[q + 1] = br; d[q + 2] = wa; d[q + 3] = le; lebt = Math.max(lebt, le); };
  const wahl = (f) => (Array.isArray(f) ? f[(Math.random() * f.length) | 0] : f);
  return {
    U, neu, boden: 0,
    /** weicher Staub am Boden. n Menge, s Stärke, o {farbe, gr, le, hoch, vx, vz} */
    staub(x, y, z, n = 6, s = 1, o = {}) { for (let i = 0; i < n; i++) { const w = Math.random() * 6.28, r = (0.5 + Math.random()) * s * 1.6; neu(x + Math.cos(w) * 0.1, y + 0.05, z + Math.sin(w) * 0.1, Math.cos(w) * r + (o.vx || 0), (0.3 + Math.random() * 0.9) * (o.hoch ?? 1), Math.sin(w) * r + (o.vz || 0), wahl(o.farbe || '#c9b89c'), 0.34, (o.gr || 0.45) * (0.7 + Math.random() * 0.7), (o.le || 0.8) * (0.7 + Math.random() * 0.6), 0, -0.4, 3.2, 0.9); } },
    rauch(x, y, z, n = 1, o = {}) { for (let i = 0; i < n; i++) neu(x + R() * 0.2, y, z + R() * 0.2, R() * 0.5 + (o.vx || 0), 0.8 + Math.random(), R() * 0.5 + (o.vz || 0), wahl(o.farbe || '#5b5650'), o.al || 0.4, o.gr || 0.7, (o.le || 1.6) * (0.7 + Math.random() * 0.6), 0, -0.5, 0.8, 1.1); },
    funken(x, y, z, n = 10, o = {}) { const s = o.tempo || 5; for (let i = 0; i < n; i++) neu(x, y, z, R() * 2 * s + (o.vx || 0), (Math.random() * 0.9 + 0.1) * s, R() * 2 * s + (o.vz || 0), wahl(o.farbe || '#ffc25a'), 1, o.gr || 0.14, 0.25 + Math.random() * 0.4, 1, 9, 1.4, -0.6); },
    glut(x, y, z, o = {}) { neu(x, y, z, o.vx || 0, o.vy || 0, o.vz || 0, wahl(o.farbe || '#ffc25a'), 1, o.gr || 0.5, o.le || 0.25, 1, 0, 0, o.wa || 0); },
    splitter(x, y, z, n = 10, o = {}) { const s = o.tempo || 4; for (let i = 0; i < n; i++) neu(x + R() * 0.3, y + R() * 0.3, z + R() * 0.3, R() * 2 * s + (o.vx || 0), Math.random() * s * 1.2 + 1, R() * 2 * s + (o.vz || 0), wahl(o.farbe || '#8a6a44'), 1, (o.gr || 0.11) * (0.5 + Math.random()), 0.7 + Math.random() * 0.7, 3, 14, 0.5, 0); },
    konfetti(x, y, z, farben, n = 60, o = {}) { for (let i = 0; i < n; i++) neu(x + R() * (o.breit || 3), y + Math.random() * 1.5, z + R() * (o.breit || 3), R() * 7, 3 + Math.random() * 7, R() * 7, farben[i % farben.length], 1, 0.10 + Math.random() * 0.08, 3 + Math.random() * 2.5, 2, 2.6, 1.6, 0); },
    spritzer(x, y, z, n = 14, o = {}) { const s = o.tempo || 4; for (let i = 0; i < n; i++) neu(x + R() * 0.3, y, z + R() * 0.3, R() * 2 * s * 0.6, (0.4 + Math.random()) * s, R() * 2 * s * 0.6, wahl(o.farbe || '#bfe3f2'), 0.8, (o.gr || 0.12) * (0.5 + Math.random()), 0.5 + Math.random() * 0.5, 4, 15, 0.3, 0); },
    ring(x, y, z, farbe = '#fffaf0', gr = 1.4, le = 0.35) { neu(x, y, z, 0, 0, 0, farbe, 1, gr * 0.35, le, 5, 0, 0, gr * 2.4 / le * 0.3); },
    leer() { for (let i = 0; i < N; i++) g[i * 4 + 1] = 0; },
    update(dt, t) {
      U.zeit.value = t; if (lebt <= 0) { pts.visible = false; return; } pts.visible = true; lebt -= dt; for (let i = 0; i < N; i++) { const q = i * 4, o = i * 3; if (g[q + 1] <= 0) continue; g[q + 1] -= dt / d[q + 3]; v[o + 1] -= d[q] * dt; const b = Math.exp(-d[q + 1] * dt); v[o] *= b; v[o + 2] *= b; if (d[q] <= 3) v[o + 1] *= b; if (g[q + 2] === 2) v[o + 1] = Math.max(v[o + 1], -1.7); p[o] += v[o] * dt; p[o + 1] += v[o + 1] * dt; p[o + 2] += v[o + 2] * dt; g[q] = Math.max(0, g[q] + d[q + 2] * dt * (g[q + 2] === 1 ? g[q] * 3 : 1)); if (p[o + 1] < this.boden + 0.03 && d[q] > 0 && g[q + 2] !== 4) { p[o + 1] = this.boden + 0.03; v[o + 1] = Math.abs(v[o + 1]) * 0.25; v[o] *= 0.6; v[o + 2] *= 0.6; } } for (const a of S.L) a.needsUpdate = true;
    },
  };
}
