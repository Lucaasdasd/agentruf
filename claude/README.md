# agentruf für Claude Code

Deutsche Telefonnummern für KI-Agenten. Das Plugin bindet den MCP-Server von agentruf ein und bringt eine
kurze Anleitung für Claude mit: Telefon-Agent anlegen, deutsche Nummer holen, Anrufe mit Zusammenfassung
und Verlauf ansehen.

agentruf ist im Aufbau. Ist keine Nummer sofort frei, kommt ein Link: Dort lädst du Ausweis und
Adressnachweis hoch (etwa 3 Minuten), dann läuft die Nummer auf deinen Namen. Sobald sie aktiv ist,
kommt eine Mail.

## Anmelden

Beim ersten Mal in Claude Code im MCP-Menü agentruf wählen und im Browser mit der E-Mail-Adresse
anmelden. Ein API-Schlüssel ist nicht nötig.

Ausgehende Anrufe sind pro Konto freizuschalten und nur für erwartete Anrufe gedacht.

## Befehle im Chat

- **telefonagent**, dahinter kurz wofür (zum Beispiel „Praxis Dr. Sommer, Vorwahl 0841“): Agent anlegen
  und Nummer holen, in einem Rutsch.
- **anrufe**, optional mit Zeitraum: letzte Anrufe zusammengefasst, Rückrufe zuerst.
- **stand**: Nummern, Agenten und laufende Nummernanträge.
- **agent-anpassen**, dahinter die Änderung: Begrüßung, Anweisungen oder Stimme ändern.

Einfach schreiben, was man will, geht genauso.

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
