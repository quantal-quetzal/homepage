# Trainingsplanassistent

Der Assistent unterstützt vorerst Schwimmeinheiten. Er sendet den aktuellen Editorentwurf, den Auftrag und ausgewählten Plankontext an die bestehende Convex-Action und OpenAI. Die Antwort ist ein Vorschlag, der in den Editor übernommen und dort gespeichert werden kann. Persönliche Notizen und individuelle Korrekturen bleiben lokal. Frühere Pläne sind keine Nachweise für Durchführung oder Lernerfolg.

## Fachliche Leitlinien

Die versionierten, beim Aufruf verwendeten Leitlinien stehen in [swimPlanningPrinciples.ts](../../convex/swimPlanningPrinciples.ts). Kennungen erlauben spätere Erweiterung und Tests unabhängig vom Modell. Es handelt sich um anpassbare Planungsgrundsätze, keine automatisch bewiesenen fachlichen Regeln: Qualität vor starker Ermüdung, Funktion eines Schnelligkeitsreizes, Kontinuität methodischer Reihen, verfügbare Rahmenbedingungen und transparente Annahmen. Fachliche Ausnahmen und Trainerpräferenzen haben Raum. Neue Leitlinien sollten Geltungsbereich, Ausnahmen, fachliche Herkunft und Tests dokumentieren; die ursprünglichen privaten Unterlagen sind noch nicht als Bausteinbibliothek übernommen oder fachlich geprüft.

## Kontext und Grenzen

Die Auswahl enthält Vorfahren, nahe Geschwister, direkte Unterpläne und bis zu fünf frühere Schwimmeinheiten derselben Gruppe; bei fehlender Gruppe nur zusätzliche Einheiten desselben Elternplans. Das Modell erhält nur aufbereitete gemeinsame Planfelder. Gruppenübergreifende oder unvollständig datierte Kontinuität ist nicht automatisch erkennbar. KI-Antworten können unpassende Serien oder unklare Annahmen enthalten. Die lokale Vorschau prüft darstellbare Strecken, garantiert aber weder fachliche Eignung noch die Einhaltung der Leitlinien. Modellgewichte werden nicht trainiert.
