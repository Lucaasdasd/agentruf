# agentruf für Claude Code und Codex

Deutsche Telefonnummern für KI-Agenten. Das Plugin bindet den MCP-Server von
[agentruf](https://agentruf.de) ein und bringt eine kurze Anleitung für den Agenten mit.

agentruf ist im Aufbau. Ist gerade keine Nummer frei, sagt agentruf das.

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
Anmeldung läuft wie bei Claude per E-Mail-Code. Das Codex-Plugin liegt im Ordner `openai/`, das Claude-Code-Plugin in `claude/`.

## Was geht

Telefon-Agent anlegen, deutsche Nummer holen, Anrufe mit Zusammenfassung und Verlauf ansehen.
Ausgehende Anrufe sind pro Konto freizuschalten und nur für erwartete Anrufe gedacht.

Anleitung: https://agentruf.de/anleitung/claude-code-telefon-mcp
Datenschutz: https://agentruf.de/datenschutz
Nutzungsbedingungen: https://agentruf.de/nutzungsbedingungen
Kontakt: luca@agentruf.de
