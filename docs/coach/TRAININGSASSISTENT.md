# Trainingsplanassistent

Der Assistent unterstützt Schwimmeinheiten. Er sendet den aktuellen Editorentwurf, den Auftrag und ausgewählten Plankontext an die bestehende Convex-Action und OpenAI. Die Antwort ist ein Vorschlag, der im Dialog überarbeitet, in den Editor übernommen und dort gespeichert werden kann. Im Vorschlag wird dieselbe Live-Vorschau wie im Editor verwendet: offene Serien bleiben erkennbar, ihre Interpretationen können dort bestätigt werden und werden zusammen mit unveränderten bestehenden Bestätigungen in den Editor übernommen. Bestätigungen gelten nur für exakt passende Textstellen. Persönliche Notizen und individuelle Korrekturen bleiben lokal. Frühere Pläne sind keine Nachweise für Durchführung oder Lernerfolg.

## Fachliche Leitlinien und Puzzleteile

Die versionierten, tatsächlich beim Aufruf verwendeten Leitlinien und Beispiele stehen in [swimPlanningPrinciples.ts](../../convex/swimPlanningPrinciples.ts). Sie sind lesbar und unabhängig von einem bestimmten Modell gepflegt. Sie betreffen Vorbereitung und Reihenfolge, die Funktion eines Schnelligkeitsreizes, methodische Kontinuität, Dauer und Organisation, Pausen und Abgänge, Umgang mit Intensitätssystemen, Sicherheit und knappe Trainingsnotation. Es sind anpassbare Planungsgrundsätze, keine automatisch bewiesenen fachlichen Regeln. Ausnahmen und Trainerpräferenzen haben Raum. Neue Leitlinien sollten Geltungsbereich, Ausnahmen und Herkunft dokumentieren und durch geeignete Prüffälle ergänzt werden.

Die Bausteine sind verkürzte, neu formulierte Anregungen aus drei von der Nutzerin bzw. dem Nutzer bereitgestellten Dateien:

- **Einfache Puzzleteile für Trainingspläne:** Vorbereitung, Technik, Aktivierung, Übergänge und Abschluss.
- **Puzzleteilmatrix Hauptserien – B-Lizenz Lehrprobe:** Kraul, Flossen, Puppe, Gurtretter, Organisation und mögliche Beobachtungsmerkmale. Die dort verwendeten Kennzeichnungen unterscheiden Beispielplan, diagnostischen Bezug und Übertragung auf Rettungssport; sie sind keine unabhängig verifizierten Quellenbelege.
- **Sechs Beispielpläne Schnelligkeit / Schnelligkeitsausdauer:** Anregung für den Zusammenhang zwischen Vorbereitung, Hauptteil, Erholung und Organisation, ohne vollständige Pläne zu übernehmen.

Die Unterlagen waren KI-generierte Entwürfe für eine Lehrprobe mit älteren leistungsorientierten Schwimmenden und ungefähr fünf Personen pro Bahn. Die Beispiele sind nicht unabhängig fachlich geprüft. Verwendete Zonenzuordnungen, Prozentgrenzen, Pulsformeln, Diagnostik- und Wettkampfannahmen werden nicht als allgemeingültige Regeln übernommen. Die Bausteine sind keine vollständige Übungssammlung und ersetzen keine fachliche Prüfung durch Trainerinnen und Trainer.

## Kontext und Grenzen

Die Auswahl enthält Vorfahren, nahe Geschwister, direkte Unterpläne und bis zu fünf frühere Schwimmeinheiten derselben Gruppe; bei fehlender Gruppe nur zusätzliche Einheiten desselben Elternplans. Das Modell erhält nur aufbereitete gemeinsame Planfelder. Gruppenübergreifende oder unvollständig datierte Kontinuität ist nicht automatisch erkennbar. KI-Antworten können unpassende Serien oder unklare Annahmen enthalten. Die lokale Vorschau prüft darstellbare Strecken, garantiert aber weder fachliche Eignung noch die Einhaltung der Leitlinien. Modellgewichte werden nicht trainiert.
