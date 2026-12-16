# agentruf für Claude Code und Codex

Deutsche Telefonnummern für KI-Agenten. Das Plugin bindet den MCP-Server von
[agentruf](https://agentruf.de) ein und bringt eine kurze Anleitung für den Agenten mit.

Am schnellsten geht es ganz ohne Einrichtung: Dein Agent öffnet
`https://agentruf.de/start?vorwahl=0841&name=…&auftrag=…` (Betrieb und was der Telefonassistent tun
soll, URL-kodiert). Du meldest dich mit E-Mail-Code an, lädst Ausweis und Adressnachweis hoch (etwa
3 Minuten), dann läuft die Nummer auf deinen Namen. Sobald sie aktiv ist, kommt eine Mail, und nach
jedem Anruf eine mit Zusammenfassung.

## Claude Code

```bash
claude plugin marketplace add Lucaasdasd/agentruf
claude plugin install agentruf@agentruf
```

Ohne Plugin geht es auch direkt:

```bash
claude mcp add --transport http agentruf https://api.agentruf.de/mcp
```

Danach in Claude Code `/mcp` öffnen, agentruf wählen und im Browser mit der E-Mail-Adresse anmelden.
Ein API-Schlüssel ist nicht nötig.

## Codex

```bash
codex plugin marketplace add Lucaasdasd/agentruf
```

Danach im Plugin-Verzeichnis den Marktplatz „agentruf“ wählen und das Plugin installieren. Die
Anmeldung läuft wie bei Claude mit der E-Mail-Adresse. Das Codex-Plugin liegt im Ordner `openai/`, das Claude-Code-Plugin in `claude/`.

## Claude Desktop, Cursor, Windsurf und andere

Für Clients, die MCP-Server lokal starten, liegt im Ordner [`mcp/`](mcp/) eine kleine Brücke (eine Datei,
keine Abhängigkeiten, Node.js 18+). Repo klonen, einmal im Browser anmelden:

```bash
git clone https://github.com/Lucaasdasd/agentruf.git ~/agentruf
node ~/agentruf/mcp/index.js login
```

Dann in die Client-Einstellungen eintragen, mit vollem Pfad:

```json
{ "mcpServers": { "agentruf": { "command": "node", "args": ["/Users/du/agentruf/mcp/index.js"] } } }
```

## Was geht

Telefon-Agent anlegen, deutsche Nummer holen, Anrufe mit Zusammenfassung und Verlauf ansehen.
Ausgehende Anrufe sind pro Konto freizuschalten und nur für erwartete Anrufe gedacht.

## Befehle im Chat

| Befehl | Was passiert |
|---|---|
| `/agentruf:telefonagent Praxis Dr. Sommer, Vorwahl 0841` | Agent anlegen und Nummer holen, in einem Rutsch |
| `/agentruf:anrufe heute` | Letzte Anrufe zusammengefasst, Rückrufe zuerst |
| `/agentruf:stand` | Nummern, Agenten und laufende Nummernanträge |
| `/agentruf:agent-anpassen freitags ab 12 Uhr geschlossen` | Begrüßung, Anweisungen oder Stimme ändern |

In Claude.ai und ChatGPT bringt der agentruf-Connector dieselben Befehle mit. Einfach schreiben, was
man will, geht genauso.

## Was die Werkzeuge ändern können

- `make_call` ruft von deiner Nummer aus wirklich an, und zwar die Nummer, die du angibst. Das geht erst,
  wenn ausgehende Anrufe für dein Konto freigeschaltet sind.
- `buy_number` holt eine Nummer für dein Konto. Ist keine frei, startet ein Antrag: Du lädst Ausweis und
  Adressnachweis auf einer verlinkten Seite hoch.
- `release_number` gibt eine Nummer zurück. Sie ist sofort nicht mehr erreichbar und kommt nicht zurück.
- `delete_agent` löscht einen Agenten, mit dem keine Nummer mehr verbunden ist.
- `create_agent` und `update_agent` können Webhook-Adressen setzen. agentruf schickt dann nach jedem
  Anruf den Bericht (Zusammenfassung, Verlauf) dorthin, mit `agent_url` das laufende Gespräch an deinen
  eigenen Agenten.

Kein Werkzeug bezahlt etwas oder ändert Zugriffsrechte.

## Anrufer werden informiert

Jeder Anruf beginnt mit einer Begrüßung, die sagt, dass eine KI spricht und das Gespräch mitgeschrieben
wird. Fehlt das in einer eigenen Begrüßung, ergänzt agentruf es, und der Anrufer kann nicht
hineinreden. Audio wird nicht aufgezeichnet. Verlauf und Zusammenfassung liegen im Konto und werden nach
30 Tagen gelöscht.

Anleitung: https://agentruf.de/anleitung/claude-code-telefon-mcp
Datenschutz: https://agentruf.de/datenschutz
Nutzungsbedingungen: https://agentruf.de/nutzungsbedingungen
Kontakt: luca@agentruf.de
