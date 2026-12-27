// Adresse dieses Spiels, für Einladungslink und QR-Code. WEB: eigene Seite mit eigenem Online-Dienst, sonst Claude-Artefakt
export const WEB = !window.claude;
/** Web-Version zum Installieren */ export const WEBSEITE = WEB ? location.origin + '/' : 'https://paddle-party.nv8wrdpf8t.workers.dev/';
export const LINK = WEB ? location.origin + location.pathname : 'https://claude.ai/artifact/Kcf3mNsh5D5bYdLBorurnm';
