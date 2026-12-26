// 3D-Daten liegen als JSON im Artefakt (…glb.json, …bin.json: Base64, meist gezippt), weil .glb und .bin nicht überall ausgeliefert werden.
// Dieses kleine Skript läuft vor dem Spiel und liefert bei fetch('x.glb') den Inhalt von x.glb.json als gewöhnliche Antwort.
{
  const roh = window.fetch.bind(window);
  window.fetch = async (was, opt) => {
    const u = typeof was === 'string' ? was : was.url || String(was), m = /^([^?#]+\.(?:glb|bin))(?=$|[?#])/.exec(u);
    if (!m) return roh(was, opt);
    let r; for (let i = 0; i < 3; i++) { try { r = await roh(m[1] + '.json'); if (r.ok) break; } catch (e) { if (i === 2) throw e; } await new Promise((f) => setTimeout(f, 400)); }
    if (!r.ok) return r;
    const j = await r.json(), t = atob(j.b), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i);
    const s = j.z ? new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')) : a;
    return new Response(await new Response(s).arrayBuffer(), { status: 200, headers: { 'content-type': 'application/octet-stream' } });
  };
}
