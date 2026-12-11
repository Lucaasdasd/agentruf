---
description: Telefonagent mit deutscher Nummer einrichten, in einem Rutsch
argument-hint: "[wofür, z. B. Praxis Dr. Sommer, Terminwünsche aufnehmen, Vorwahl 0841]"
---

Ich möchte eine deutsche Telefonnummer mit KI-Telefonagent von agentruf. Wofür und mit welcher Vorwahl, steht am Ende dieser Nachricht (falls ich es dazugeschrieben habe).

Richte bitte alles für mich ein, mit den agentruf-Werkzeugen und ohne dass ich etwas technisch machen muss:

1. Wenn noch etwas Wichtiges fehlt (z. B. der Name meiner Firma oder Praxis), frag mich einmal kurz danach. Alles andere nimm sinnvoll an und sag mir die Annahmen in einem Satz.
2. Leg mit `create_agent` einen Agenten an: freundliche deutsche Begrüßung mit Firmennamen, die sagt, dass hier eine KI spricht, und Anweisungen, was er erfragen soll (Name, Rückrufnummer, Anliegen) und was er nicht zusagen darf. Standardstimme, außer ich wünsche etwas anderes.
3. Hol mit `buy_number` (mit `agent_id`, und `area_code`, wenn ich eine Vorwahl genannt habe) die Nummer. Ist sie sofort da, nenn sie mir. Kommt ein `number_request`, gib mir nur den Link und sag in zwei Sätzen, was dort passiert: Ausweis und Adressnachweis hochladen, etwa 3 Minuten; ich bekomme eine Mail, sobald die Nummer aktiv ist. Frag mich keine Ausweisdaten im Chat.
4. Schließ mit einer kurzen Zusammenfassung: Nummer oder Link, Begrüßung, und dass ich Änderungen einfach hier im Chat sagen kann.
