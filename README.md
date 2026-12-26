# Paddle Party

Padel fürs Handy: Einzel und Doppel gegen die KI oder online mit Freunden. Ohne Anmeldung.

- `public/` das Spiel (three.js, ohne Bauschritt)
- `src/server.js` kleiner Server: Lobbys, wer online ist, Rangliste (Cloudflare Worker mit Durable Objects)

Lokal starten: `npm install`, dann `npm run dev`.
Online stellen: Repository in Cloudflare unter "Workers" importieren, Befehl `npx wrangler deploy`. Jeder weitere Push wird automatisch veröffentlicht.
