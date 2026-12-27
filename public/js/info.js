// Info: Impressum und Datenschutz als eigene Seite im Spiel. Liegt über allem, Schließen führt genau dorthin zurück, wo man war.
// Die Texte beschreiben, was src/server.js und dienst.js speichern. Ändert sich dort etwas, hier mitziehen.
const IMPRESSUM = `<p>Offenlegung nach § 25 Mediengesetz</p>
<p><b>Medieninhaber und Betreiber</b><br>Fabian Holzer<br>2851 Krumbach<br>Österreich</p>
<p><b>Kontakt</b><br><a href="mailto:hallo@fabianholzer.at">hallo@fabianholzer.at</a></p>
<p>Paddle Party ist ein privates, kostenloses Spiel ohne Werbung und ohne Käufe.</p>`;
const DATENSCHUTZ = `<p class="stand">Stand: 27. Dezember 2026</p>
<p>Du kannst ohne Konto spielen. Es gibt keine Werbung, keine Analyse deines Verhaltens und keine Cookies von Paddle Party. Hier steht, welche Daten das Spiel trotzdem braucht.</p>

<h2>Wer verantwortlich ist</h2>
<p>Fabian Holzer, 2851 Krumbach, Österreich, <a href="mailto:hallo@fabianholzer.at">hallo@fabianholzer.at</a></p>

<h2>Wenn du das Spiel öffnest</h2>
<p>Dein Gerät verbindet sich mit dem Server. Dabei werden deine IP-Adresse und technische Angaben wie Browser und Uhrzeit verarbeitet, damit das Spiel geladen und vor Angriffen geschützt werden kann. Solange du online bist, hält der Spielserver deine IP-Adresse zur laufenden Verbindung fest.</p>

<h2>Dein Profil und die Rangliste</h2>
<p>Gespeichert werden dein Spielname, eine zufällige Spielerkennung, deine Figur, deine Schlaghand, Punkte, Siege und Niederlagen sowie deine letzten zwölf Ergebnisse mit Zeitpunkt und Namen der Beteiligten.</p>
<p><b>Diese Angaben sind für alle Spieler sichtbar.</b> Andere sehen auch, ob du gerade online bist, in einer Lobby wartest oder spielst. Nimm deshalb einen Spitznamen, nicht deinen vollen Namen.</p>

<h2>Wenn du ein Konto anlegst</h2>
<p>Das Konto ist freiwillig. Dafür werden deine E-Mail-Adresse, ein Prüfwert deines Passworts, der Schlüssel deines Profils, deine Freundesliste und deine Einstellungen gespeichert. Dein Passwort selbst wird nie übertragen. Diese Angaben sehen andere Spieler nicht.</p>
<p>Gegen das Ausprobieren von Passwörtern merkt sich der Server Fehlversuche und neue Konten mit E-Mail-Adresse und IP-Adresse. Diese Einträge zählen zehn Minuten lang und werden danach beim nächsten Anmeldeversuch auf dem Server gelöscht.</p>

<h2>Wenn du in einer Lobby spielst</h2>
<p>Damit das Spiel flüssig läuft, verbinden sich die Geräte einer Lobby direkt miteinander. <b>Dabei können die Geräte der Mitspieler deine IP-Adresse sehen.</b> Zum Aufbau der Verbindung wird ein Server von Cloudflare abgefragt. Klappt die direkte Verbindung nicht, läuft das Spiel nur über den Spielserver. Spielzüge werden dort weitergeleitet und nicht dauerhaft gespeichert.</p>

<h2>Was auf deinem Gerät liegt</h2>
<p>Im Speicher deines Browsers liegen dein Profil, der Schlüssel dazu, Freunde, Einstellungen, deine E-Mail-Adresse, falls du ein Konto hast, und Aufzeichnungen deiner letzten Ballwechsel. Das ist für das Spiel nötig und dient nicht der Verfolgung. Du kannst alles entfernen, indem du die Websitedaten im Browser löschst.</p>

<h2>Rechtsgrundlagen</h2>
<ul>
<li>Spiel, Profil, Rangliste, Lobby und Konto: damit du das Spiel so nutzen kannst, wie du es möchtest (Art. 6 Abs. 1 lit. b DSGVO)</li>
<li>Schutz vor Angriffen und Missbrauch: berechtigtes Interesse an einem sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO)</li>
</ul>
<p>Du musst keine Daten angeben. Ohne Verbindung zum Server gehen aber Online-Spiel und Rangliste nicht, ohne E-Mail-Adresse gibt es kein Konto.</p>

<h2>Wer die Daten bekommt</h2>
<p>Website, Spielserver und Datenbank laufen bei Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA. Cloudflare verarbeitet die Daten im Auftrag. Dabei können Daten in die USA gelangen. Cloudflare stützt sich dafür auf das EU-US Data Privacy Framework und auf Standardvertragsklauseln. Mehr dazu steht im <a href="https://www.cloudflare.com/dpa" target="_blank" rel="noopener noreferrer">Vertrag zur Auftragsverarbeitung</a>, dort findest du auch die Klauseln.</p>
<p>Es werden keine Daten verkauft. Teilst du eine Einladung über WhatsApp, gelten dort die Regeln von WhatsApp.</p>

<h2>Paddle Party auf Claude</h2>
<p>Das Spiel gibt es auch als Seite auf claude.ai. Dort laufen Anmeldung, Online-Spiel und Rangliste über Anthropic. Dafür gilt zusätzlich die Datenschutzerklärung von Anthropic. Ein Konto mit E-Mail und Passwort gibt es in dieser Fassung nicht.</p>

<h2>Wie lange gespeichert wird</h2>
<p>Profil, Ergebnisse und Konto bleiben gespeichert, bis du sie löschst. Im Spiel geht das unter Einstellungen mit „Profil löschen“, oder du schreibst eine E-Mail. In den Sicherungen von Cloudflare können gelöschte Daten noch bis zu 30 Tage enthalten sein. In den letzten Ergebnissen deiner Mitspieler kann dein Spielname stehen bleiben, bis neuere Partien ihn verdrängen. Auf Wunsch wird er auch dort entfernt.</p>

<h2>Kinder und Jugendliche</h2>
<p>Bist du unter 14, frag bitte deine Eltern, bevor du online spielst oder ein Konto anlegst.</p>

<h2>Deine Rechte</h2>
<p>Du kannst Auskunft, Berichtigung, Löschung, Einschränkung und die Herausgabe deiner Daten verlangen. Einer Verarbeitung aus berechtigtem Interesse kannst du widersprechen. Eine E-Mail an <a href="mailto:hallo@fabianholzer.at">hallo@fabianholzer.at</a> genügt.</p>
<p>Du kannst dich auch bei der Österreichischen Datenschutzbehörde beschweren: Barichgasse 40&#8288;–&#8288;42, 1030 Wien, <a href="mailto:dsb@dsb.gv.at">dsb@dsb.gv.at</a>, <a href="https://www.dsb.gv.at/" target="_blank" rel="noopener noreferrer">dsb.gv.at</a></p>`;
const TEILE = [['impressum', 'Impressum', IMPRESSUM], ['datenschutz', 'Datenschutz', DATENSCHUTZ]];
let offen = null;
export function zeigeInfo(teil = 'impressum') {
  if (offen) return; const vorher = document.activeElement, e = offen = document.createElement('section'); e.id = 'info'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Info');
  e.innerHTML = `<header><h1>Info</h1><button class="zu" aria-label="Schließen"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="seg">${TEILE.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('')}</div><div class="roll"><article></article></div>`;
  const roll = e.querySelector('.roll'), zeig = (k) => { e.querySelector('article').innerHTML = TEILE.find((t) => t[0] === k)[2]; roll.scrollTop = 0; for (const b of e.querySelectorAll('.seg button')) b.setAttribute('aria-pressed', String(b.dataset.k === k)); };
  const taste = (q) => { if (q.key === 'Escape') { q.stopPropagation(); zu(); } }, zu = () => { removeEventListener('keydown', taste, true); e.remove(); offen = null; vorher?.focus?.({ preventScroll: true }); };
  e.querySelector('.zu').addEventListener('click', zu); for (const b of e.querySelectorAll('.seg button')) b.addEventListener('click', () => zeig(b.dataset.k)); addEventListener('keydown', taste, true); zeig(teil); document.body.append(e); e.querySelector('.zu').focus({ preventScroll: true });
}
