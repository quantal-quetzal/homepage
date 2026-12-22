# Trainingswerkstatt

Produkt- und Entwicklungsdokumentation für die Route `/coach`. Der **Istzustand** beschreibt den Code im Arbeitsstand. Der **Zielzustand** beschreibt die gewünschte Bedienung und hält offene Entscheidungen fest. Lokale Verfügbarkeit und veröffentlichter Stand können sich unterscheiden.

- [Istzustand](#istzustand)
- [Zielzustand](#zielzustand)
- [Speicher, Ausgaben und Betrieb](#speicher-ausgaben-und-betrieb)
- [Entwicklung und Funktionsprüfung](#entwicklung-und-funktionsprüfung)
- [Fachliche Grundlagen](#fachliche-grundlagen)

Der [frühere Vereinfachungsplan](PLAN.md) dokumentiert die Entwicklung des Konzepts. Der [Vorlagenvergleich](VORLAGEN.md) hält Anregungen aus anderen Arbeitsmaterialien fest. Für die heute verfügbare Bedienung gilt der Istzustand dieser README.

## Istzustand

### Einstieg und Orientierung

| Einstieg in der Bibliothek | Ablauf |
|---|---|
| **Training planen** | Direkt eine Ausarbeitung schreiben oder früheren Trainingstext als Vorlage wählen. Titel, Datum und Zuordnung sind optional. Speichern legt die Einheit an. |
| **Saison planen** | Das Jahr anklicken oder die erste und letzte Kalenderwoche wählen. Die Saison öffnet sich sofort mit automatisch vergebenem Namen. |
| **JSON importieren** oder **Beispiel öffnen** | Ein eigenes Vorhaben aus einer Sicherung oder einem Beispiel anlegen. Die Vorhaben bleiben in der Bibliothek getrennt. |

Der **Planbaum** ist die Hauptnavigation. Er zeigt eine kompakte Zeile pro Knoten und klappt beim Öffnen die erste Ebene sowie den aktiven Pfad auf. Lange Namen sind gekürzt. Der vollständige Name, die Ebene und der Zeitraum stehen in der Zeilenbeschreibung. Auf schmalen Bildschirmen lässt sich der Baum bei Bedarf einblenden.

Der Planbaum öffnet den ausgewählten Knoten. Basisdaten, Kalender und vorhandene Inhalte stehen gemeinsam in einer Kachel. „Bearbeiten“ öffnet die Basisdaten in einem Dialog; die Trainingsausarbeitung wird separat in derselben Kachel bearbeitet. Im Mikrozyklus steht der Wochenkalender direkt in der Planansicht.

### Bedeutung der Planungsebenen

| Ebene | Wofür sie verwendet wird |
|---|---|
| Mehrjahresplanung | Mehrere Saisons innerhalb eines längeren Vorhabens. |
| Jahresplan / Saison | Saisonal gültiger Zeitraum, optionale Saisonziele, Highlights und Makrozyklen. Jahresplan und Saison sind dieselbe Ebene. |
| Makrozyklus | Längerer Abschnitt mit eigenem Schwerpunkt. Seine Mesophasen beschreiben den Verlauf. Umfang, Belastung und Trainingsrhythmus werden auf dieser Ebene nicht als Planwerte gespeichert. Eine Planwoche kann hier trotzdem als eigene Vorlage hinterlegt werden. |
| Mesozyklus | Abschnitt mit fachlicher Phase und Schwerpunkt. Seine Kalenderwochen werden als Mikrozyklen angelegt. |
| Mikrozyklus | Konkrete Trainingswoche mit ihren Einheiten. An den Grenzen einer Mesophase kann er eine Teilwoche sein. |
| Trainingseinheit | Kalendereintrag mit optionaler Uhrzeit, Trainingsart, Dauer und Ausarbeitung. Einheiten können auch einem übergeordneten Plan zugeordnet sein, bevor passende Unterzyklen existieren. |

Saisonziele sind optional. Ein Fachfeld für Sport oder Bereich entfällt. Bei Schwimmeinheiten kann der Umfang aus der Ausarbeitung berechnet werden. Der Zeitbaum beschreibt die zeitliche Zuordnung von Plänen. Eine Gruppe ist derzeit eine Bezeichnung im Plan, Personen und Organisationen haben kein eigenes Beziehungsmodell.

### Saison und Makrozyklen

- Eine Saison umfasst vollständige ISO-Kalenderwochen von Montag bis Sonntag. Die Jahresbuttons wählen ein ISO-Wochenjahr. Damit schließen aufeinanderfolgende Jahresvorgaben ohne Lücke an. Ein eigener Zeitraum wird ebenfalls in Wochen angegeben.
- Unter **Makrozyklen planen** öffnet sich die Jahresachse mit Monaten und Kalenderwochen. Dort werden auch Termine bearbeitet. Ein Saisonhighlight kann die Aufteilung bestimmen. Ein gewöhnlicher Wettkampf oder ein besonderer Zeitraum wie Ferien dient in der Achse zur Orientierung. Beim Hinzufügen reicht für einen Termin ein Datum. Der Name ist optional. Besondere Zeiträume können ein Ende haben. Bereits gespeicherte mehrtägige Highlights bleiben erhalten.
- **Makros aus Highlights vorschlagen** erzeugt eine durchgehende Aufteilung. Um ein datiertes Highlight bleibt der gesamte Termin zusammen. Die nächste Grenze wird möglichst auf einen Montag gelegt. Ohne Highlights entsteht ein durchgehender Aufbau. Ein Vorschlag auf Makroebene legt zunächst Makrozyklen an. Mesophasen werden im jeweiligen Makrozyklus geplant.
- Balken lassen sich in Wochenschritten verschieben. Beim Ziehen von Grenzen rasten Start und Ende möglichst an Montag und Sonntag ein. Gemeinsame Grenzen verschieben sich mit. Für Ausnahmen gibt es genaue Datumsfelder. Zyklen können geteilt, verbunden und entfernt werden. Lücken sind sichtbar und können durch Anklicken gefüllt werden. Änderungen am Entwurf lassen sich rückgängig machen.
- Eine Highlight-Warnung auf Makroebene benennt den Termin, wenn er keinem Makrozyklus vollständig zugeordnet werden kann. Das ist für die spätere Ableitung eines Wettkampfzyklus relevant. Eine Saison mit bestehender Gliederung wird beim erneuten Aufteilen als Kopie gespeichert. Diese Kopie enthält die Saison und ihre Makrozyklen. Vorhandene Mesozyklen und Einheiten bleiben im ursprünglichen Vorhaben.

### Mesozyklen und automatische Mikrozyklen

**Mesozyklen planen** verwendet im Makrozyklus dieselbe grafische Zeitachse. Hier lassen sich Vorschläge übernehmen oder bestehende Mesozyklen mit Name, Phase und Zeitraum bearbeiten. Auf der Achse erscheinen die Termine im sichtbaren Makrozeitraum. Der Mesoeditor zeigt Lücken zwischen Zyklen. Die Warnung zur Zuordnung von Saisonhighlights gehört zum Makroeditor.

Die Automatik verwendet die Phasen **Einleitung**, **Grundlagen**, **Vorbereitung**, **Wettkampf** und **Übergang**. Die Vorschläge folgen Kalenderwochen, soweit der Makrozeitraum reicht:

- **Einleitung und Grundlagen.** Bei ausreichender Zeit entsteht eine kurze Einleitung. Grundlagenblöcke sind auf vier Kalenderwochen begrenzt. Acht Wochen Grundlagen ergeben zwei Vierwochenblöcke.
- **Vorbereitung.** Bei ausreichendem Vorlauf gibt es vor dem Tapering eine eigene Phase zur wettkampfspezifischen Vorbereitung.
- **Wettkampf.** Der Zyklus enthält das Tapering vor dem Saisonhighlight und den gesamten Wettkampf. Standard sind rund zwei Wochen Vorlauf. Die Automatik kann intern auch eine oder drei Wochen ansetzen. Der Vorlauf wird an der Wochengrenze und am Makrostart angepasst. Die Phase endet möglichst am Sonntag der letzten Wettkampfwoche. Routinetermine lösen keinen eigenen Taper aus.
- **Übergang.** Der Übergangszyklus beginnt in der Woche nach dem Wettkampf und dient der Erholung und Rückkehr ins Training. Standard sind bis zu sieben Tage innerhalb des Makrozyklus. Weiterer Platz kann als Wiedereinstieg geplant werden.

Beim Speichern einer datierten Mesophase erzeugt die App ihre Mikrozyklen als Kalenderwochen. Der Zeitraum einer automatisch erzeugten Woche folgt der Mesophase; bearbeitete Basisdaten kennzeichnen sie als angepasst und schützen sie vor automatischer Entfernung. Die bisherige separate Mikrozyklusmaske entfällt. Leere automatisch erzeugte Wochen passen sich bei geänderten Grenzen an. Eine belegte Woche kann als Ganzes in eine passende Mesophase wechseln. Die Übernahme meldet einen Konflikt, wenn eine vorhandene Woche geteilt würde oder aus der Aufteilung herausfiele. Bereits vorhandene datierte Mesopläne erhalten beim Laden fehlende Wochen. Das erzeugt keine Trainingseinheiten.

### Wochenkalender und Einheiten

Der Wochenkalender des Mikrozyklus zeigt sieben Spalten von Montag bis Sonntag. Termine ohne Uhrzeit stehen oberhalb des Zeitrasters, und datierte Rahmentermine erscheinen am betroffenen Tag. Auf schmalen Bildschirmen scrollt der Kalender horizontal.

- **Eintragen.** Das Plus am Tag öffnet einen Eintrag ohne Uhrzeit. Ein Klick ins Zeitraster übernimmt Tag und Uhrzeit. Der Eintrag fragt nach Titel/Ort und Art (Schwimmen, Kraft oder Sonstiges). Datum und gegebenenfalls Uhrzeit kommen aus der gewählten Kalenderposition.
- **Verschieben.** Einträge können auf einen anderen Tag oder in einen anderen Zeitslot gezogen werden. Der Griff am unteren Rand ändert die Dauer. Zeitänderungen beim Ziehen rasten in 15-Minuten-Schritten ein. Datum, Uhrzeit und Dauer werden über die Kalenderposition beziehungsweise den Ziehgriff verändert.
- **Ausarbeiten.** Ein Klick auf eine bestehende Einheit öffnet ein Menü: „Details“ führt direkt zur Einheit, „Löschen“ entfernt sie nach Bestätigung. In den Einheitsdetails werden Titel/Ort, Art und Ausarbeitung bearbeitet. Ein Eintrag kann sofort oder später ausgearbeitet werden. Änderungen an Tag, Uhrzeit und Dauer erhalten die Identität und den Inhalt der Einheit. Bei einer passenden Woche wird sie zeitlich zugeordnet. Wenn Unterzyklen fehlen, kann eine Einheit vorerst auf der betreffenden höheren Ebene stehen.

### Planwoche und konkrete Kalenderwoche

Die **Planwoche** ist eine Vorlage für wiederkehrende Trainingstermine. Eine **Kalenderwoche** enthält die tatsächlich geplanten Einheiten. Den Unterschied macht die Übernahme bewusst sichtbar.

1. In Saison, Makro, Meso oder Mikro die **Planwoche** öffnen. Ein Eintrag enthält Wochentag, Titel/Ort und Art sowie optional Uhrzeit und Dauer.
2. **Übergeordnete Planwoche nutzen** verwendet die nächstgelegene Vorlage im Pfad zum Saisonplan. Der Wochenkalender im Mikrozyklus zeigt die Quelle an. **Eigene Planwoche** ersetzt die Vorlage auf dieser Ebene und für ihre Kinder, soweit diese keine eigene Vorlage haben. Eine leere eigene Planwoche pausiert die Vorgaben aus der höheren Ebene.
3. **Aus Planwoche übernehmen** trägt passende Einheiten für die sichtbare Woche und den Zeitraum des ausgewählten Plans ein. Bereits vorhandene Einträge mit gleicher Gruppe, gleichem Tag, gleicher Trainingsart und gleicher Startzeit werden beim Übernehmen berücksichtigt.
4. Eine Einheit kann anschließend verschoben, angepasst oder ausgearbeitet werden. Spätere Änderungen der Vorlage schreiben vorhandene Kalendertermine nicht um. Die Vorlage enthält Zeitfenster und Trainingsart, keine kopierten Trainingsausarbeitungen.

Beispiel: Die Saison gibt montags um 17 Uhr Wasser vor. Der Makrozyklus zeigt diese Saison als Quelle. Ein Mesozyklus mit eigener Planwoche kann montags stattdessen Athletik vorgeben. Im Mikrozyklus darunter erscheint der Mesozyklus als Quelle. Erst beim Übernehmen entsteht der konkrete Termin.

### Trainingsausarbeitung und KI

Die Ausarbeitung ist Markdown in der Einheit. Der Editor unterstützt Überschriften, Listen und Tabellen. Enter übernimmt Einrückungen und Listenzeichen, zählt nummerierte Listen weiter und beendet eine leere Listenzeile; Strg/⌘+Enter speichert weiterhin. Die Live-Vorschau aktualisiert sich nach einer kurzen Schreibpause. Erkannte Serien sind anklickbar und führen zur betreffenden Zeile. Direkt folgende beschreibende Markdown-Listen erscheinen als Details der Serie; nach einem Doppelpunkt ist auch eine Leerzeile möglich. Listen mit eigenen oder unklaren Strecken bleiben eigenständig und werden nicht als bloße Details umgedeutet.

```markdown
## Einschwimmen
200 m locker

## Hauptteil
4 × 50 m Technik, P 20s
4 × 200 m Kraul, BZ 3

## Ausschwimmen
300 m locker
```

Der lokale Rechner erkennt eindeutige Meterangaben und zeigt für das Beispiel 1.500 m. Überschriften, Zitate, Codeblöcke und von Hand geschriebene Tabellen zählen nicht zur Strecke. Für einfache, mehrdeutige Schreibweisen kann der Editor eine lokale Lesart anbieten. Bei neuen Schwimmeinheiten wird die vollständige Summe automatisch als Planumfang gespeichert. Bei offenen Serien bleibt der automatische Umfang offen. Bereits gespeicherte Umfänge gelten zunächst als manuell und werden nicht überschrieben; die automatische Berechnung kann in den Angaben zur Einheit eingeschaltet werden. Name, Datum, Angaben und Ausarbeitung werden gemeinsam gespeichert.

Aus dem Beispiel-PDF für Wochenpläne sind unter anderem `8x12,5m`, `2x6x25m`, Teilstrecken wie `4x50m: 25m Technik + 25m Kraul` und beschriftete Pyramiden als Testfälle abgedeckt. Eindeutige Teilstrecken werden nicht zur bereits angegebenen Strecke addiert. Angaben wie `P. 20’’` bleiben Pausen, und Abgänge wie `@70’’` erscheinen getrennt in ihrer ursprünglichen Schreibweise. Ein klar abgesetzter Summenwert wird nicht erneut addiert. Bei einer mehrdeutigen Summe oder einer aktiven Serienpause bleibt die Stelle offen. Rundenblöcke wie „3x folgendes“ und Stationsangaben können eine lokale Rechnung zur Bestätigung anbieten. Bei mehrspaltigen PDF-Plänen jeweils den Text einer Einheit aus ihrer Spalte kopieren.

Die optionale Schaltung **KI für diesen Entwurf** sendet nach einer Schreibpause geeignete, noch offene Serien mit Meterangaben. Unvollständige Klammern und abgebrochene Pausenangaben warten. Nur die betreffenden Passagen werden übermittelt. Sie können persönliche Angaben enthalten. Der Editor rechnet die vorgeschlagenen Faktoren lokal und übernimmt die Lesart erst nach Bestätigung. **Lokal merken** speichert bis zu 60 bestätigte Passagen im Browser. **Vergessen** entfernt diese Merkhilfe. Der Originaltext bleibt erhalten.

Eine Einheit kann als Schwimmen, Kraft oder Sonstiges gekennzeichnet werden. Kraft und Sonstiges zeigen den Text ohne Schwimmrechnung; Umfang und Einheit werden manuell eingetragen. Ältere Einheiten ohne Kennzeichnung behalten die bisherige Schwimmrechnung, bis die Trainingsart geändert wird.

**Vorschläge holen** ist ein separater KI-Ablauf für Vorschläge zum ausgewählten Plan. Er nutzt begrenzten Kontext aus der Hierarchie. Felder werden zur Übernahme angeboten. Explizite individuelle und Planwochen-Daten gehören nicht zum allgemeinen KI-Kontext. Freitexte können weiterhin persönliche Angaben enthalten. Die Serienerkennung wurde lokal mit simulierten Antworten geprüft. Für eine reale Anfrage muss die zugehörige Action auf dem konfigurierten Backend verfügbar sein.

## Zielzustand

### Kompakt ansehen und bewusst bearbeiten

Die Zyklen werden zu Beginn geplant und anschließend vor allem nachgeschlagen. Das geplante Bedienmodell ist **eine kompakte Anzeige als Standard und ein eigener Einstieg „Zyklen bearbeiten“**. Dieser Modus ist noch nicht implementiert.

| Ebene | Kompakte Anzeige | Zyklen bearbeiten |
|---|---|---|
| Saison | Saisonziele, Highlights und Makros auf einer Jahresachse. | Kalenderwochen und Highlights ändern, Makros vorschlagen und Grenzen bearbeiten. |
| Makrozyklus | Zeitraum, Schwerpunkt und Mesophasen auf einer Achse. | Mesophasen vorschlagen, verschieben, teilen, verbinden oder entfernen. |
| Mesozyklus | Phase, Zeitraum und zugehörige Wochen. Belegte Wochen lassen sich an der Zahl der Einheiten erkennen. | Zeitraum und Schwerpunkt bearbeiten. Auswirkungen auf die zugehörigen Wochen und Einheiten vor dem Speichern sehen. |
| Mikrozyklus | Wochenkalender mit konkreten Einheiten direkt im Plan. | Die Wochenstruktur folgt der Mesophase. Änderungen an Einheiten und an der Planwoche bleiben im Wochenkalender erreichbar. |

Ein Trainer soll eine fertige Gliederung wieder öffnen und in Ruhe prüfen können. Die Anzeige braucht dafür keinen verpflichtenden Status „abgeschlossen“. Ein verschobener Wettkampf ist ein Anlass, den passenden Zyklus erneut zu bearbeiten. Der Planbaum, die Auswahl und der Elternzeitraum bleiben beim Wechsel sichtbar.

### Wie eine Änderung ablaufen soll

1. **Bearbeitung am ausgewählten Knoten öffnen.** Der Einstieg benennt die Ebene und öffnet die bereits vorhandene Zeitachse für Makro- oder Mesozyklen.
2. **Im Entwurf arbeiten.** Verschieben, Teilen, Zusammenführen und Lücken füllen wirken zunächst in der Vorschau. Die aktuelle Planung bleibt bis zur Übernahme gültig.
3. **Auswirkungen vor der Übernahme anzeigen.** Nur Hinweise mit einer konkreten Folge oder Handlung zeigen. Beispiele sind eine neu entstehende Lücke, eine geteilte belegte Woche oder ein Highlight, das bei der Mesoableitung nicht mehr vollständig zugeordnet wäre.
4. **Übernehmen oder verwerfen.** Bei Übernahme sollen unberührte Pläne und Einheiten ihre IDs, und Ausarbeitungen behalten. Eine Änderung, die nicht eindeutig übernommen werden kann, braucht eine konkrete Zuordnung oder Korrektur. Verwerfen führt in dieselbe kompakte Ansicht zurück.
5. **Im Alltag weiterplanen.** Termin, Uhrzeit, Dauer und Ausarbeitung einer Einheit bleiben unabhängig vom Modus für Zyklusgrenzen bearbeitbar. Die Planwoche bleibt eine ausdrücklich übernommene Vorlage.

### Offene Entscheidungen für den nächsten Ausbau

- **Umplanung im Original.** Festlegen, welche Änderungen an einer bestehenden Saison sicher im selben Vorhaben übernommen werden können. Eine Kopie bleibt eine brauchbare Option zum Vergleichen größerer Varianten. Der aktuelle Makroablauf verwendet sie bei bereits gegliederten Saisons als Standard.
- **Vorschau der Folgen.** Festlegen, wie belegte Wochen und betroffene Einheiten bei einer Veränderung gezeigt und gegebenenfalls einem anderen Zyklus zugeordnet werden. Die Vorschau soll konkrete Termine nennen.
- **Wiederkehrende Zeiten über Phasengrenzen.** Prüfen, wie eine Woche mit zwei angrenzenden Mesophasen und unterschiedlichen Planwochen verständlich zusammen angezeigt wird. Heute gilt bei der Übernahme die Vorlage des ausgewählten Pfads und der sichtbare Planzeitraum.
- **Ausgabe und Nacharbeit.** Gedruckte Einheiten sollen mit Platz für handschriftliche Änderungen brauchbar bleiben. Ein späterer Rückimport muss Änderungen sichtbar machen und bestätigen lassen.
- **Personen, Zusammenarbeit und externe Pläne.** Individuelle Anpassungen sind vorerst aus der Bedienung entfernt. Bei einer späteren Wiederaufnahme sollen Gruppentraining, Zugehörigkeit zu Verein oder Kader, Planzuweisung und tatsächliche Teilnahme getrennt modelliert werden. Mehrbenutzerbetrieb, Cloud-Synchronisation, Rollen und ein Kalenderabgleich sind derzeit keine Voraussetzung für die Zyklus- und Wochenplanung.

## Speicher, Ausgaben und Betrieb

### Lokale Daten und Migration

- Die Bibliothek liegt im Browser in getrennten `localStorage`-Einträgen mit dem Präfix `trainerstudio-project-v2:`. Ein älterer Stand unter `trainerstudio-poc-plan-v1` wird als eigenes Vorhaben migriert. Maßgeblich sind Browserprofil und Origin.
- Die Oberfläche meldet erkannte Schreibkonflikte mit anderen Tabs und bietet bei einer ungespeicherten Fassung eine JSON-Sicherung an. Rückgängig und Wiederholen arbeiten auf der Bearbeitungshistorie des geöffneten Vorhabens im Arbeitsspeicher. Die Historie wird beim Verlassen des Vorhabens nicht als Revisionsverlauf gespeichert.
- JSON mit `version: 4` enthält `rootPlan`, `subplans` und `activeNodeId`. Es speichert auch Wochenplanvorlagen, genaue Einheitenzeiten und bestätigte Lesarten. Der Import akzeptiert Version 2, Version 3 und frühere unversionierte Formen. Er prüft die Hierarchie und legt gültige Sicherungen als zusätzliches Vorhaben an. Alte Trainingsplan-Blätter können in die Ausarbeitung ihrer Einheit überführt werden.
- Beim Laden oder Import werden Saisonränder auf volle Wochen erweitert. Makrozyklen an den bisherigen Rändern wachsen mit. Bestehende innere Lücken werden dadurch nicht aufgefüllt. Fehlende Mikrozyklen in datierten Mesoplänen werden ergänzt. Das frühere Sportfeld und die entfernten Umfangs-, Belastungs- und Rhythmusfelder an Makrozyklen werden bereinigt. Ältere individuelle Daten können weiterhin in Sicherungen vorkommen.

### Ausgaben

- **Vorhaben sichern** lädt die strukturierte JSON-Datei für Backup und Rückimport herunter. Sie kann persönliche Daten enthalten.
- **Drucken & exportieren** bietet Druck beziehungsweise PDF für den ausgewählten Plan oder die Zeitachse; im Mikrozyklus zusätzlich für die angezeigte Woche. Die Druckvorschau zeigt die gewählte Ansicht; die Woche und die gespeicherte Zeitachse haben außerdem eigene Druckknöpfe. Im Makro- und Mesozyklen-Editor lässt sich der aktuelle Entwurf drucken. HTML und bei vorhandener Ausarbeitung Markdown beziehen sich auf den ausgewählten Plan. Die CSV-Ausgabe umfasst den Planbaum. Druck und HTML können Platz für handschriftliche Notizen beziehungsweise die gemeinsamen Planinhalte enthalten. Sie dienen als Arbeitskopien. Für eine vollständige Sicherung ist JSON maßgeblich.
- Ein direkter Export nach Google Docs oder Sheets ist optional konfigurierbar. Er erzeugt eine Kopie zum Weiterbearbeiten. Änderungen an der Kopie werden nicht mit dem Plan abgeglichen.

### Integration und Konfiguration

| Einstellung | Verwendung |
|---|---|
| `VITE_CONVEX_URL` | Optionaler Convex-Endpunkt für KI-Funktionen. Die Planbibliothek selbst liest und schreibt im Browser. |
| `OPENAPI_API_KEY` | Server-Secret für die vorhandenen Convex-Actions. In der Anwendung wird es auf dem Server gelesen. |
| `VITE_GOOGLE_CLIENT_ID` | Optionaler Browser-Client für Google OAuth mit passendem Origin. Google Identity wird erst für den direkten Export geladen. Der Export verwendet `drive.file`. |

`/coach` ist clientseitig und mit `noindex, nofollow` versehen. Das steuert die Indexierung. Zugangsrechte für veröffentlichte Dienste sind separat zu regeln. Die KI-Actions nutzen die Responses API mit `store: false`. Vor Änderungen an Convex gelten die Hinweise in [AGENTS.md](../../AGENTS.md) und die Dokumentation der im Projekt installierten Version.

## Entwicklung und Funktionsprüfung

Mit Node.js 24 und der pnpm-Version aus `package.json`:

```sh
pnpm install
pnpm dev
pnpm check
```

In Vite die Route `/coach` öffnen. Die lokale Arbeit mit Plänen, die Kalenderfunktionen und lokale Dateiausgaben benötigen keinen gestarteten Convex-Server. `pnpm check` führt Typprüfung, Tests und Produktionsbuild aus.

| Zuständigkeit | Einstieg im Code |
|---|---|
| Bibliothek, Planbaum, Navigation, Bearbeitung und Historie | [CoachPage.tsx](../../src/pages/CoachPage.tsx) |
| Saisonstart und Anlagedialoge | [CreationDialog.tsx](../../src/coach/CreationDialog.tsx) |
| Makro- und Mesoeditor, Vorschläge und Wochenraster der Zyklen | [MacroPlanner.tsx](../../src/coach/MacroPlanner.tsx), [macroTimeline.ts](../../src/coach/macroTimeline.ts), [periodization.ts](../../src/coach/periodization.ts) |
| Planwoche, Vererbung und Übernahme | [PlanWeekDialog.tsx](../../src/coach/PlanWeekDialog.tsx), [planWeek.ts](../../src/coach/planWeek.ts) |
| Kalenderwoche, Einträge und Zuordnung | [WeeklyOverview.tsx](../../src/coach/WeeklyOverview.tsx), [WeekCalendar.tsx](../../src/coach/WeekCalendar.tsx), [weekCalendar.ts](../../src/coach/weekCalendar.ts), [quickPlanning.ts](../../src/coach/quickPlanning.ts) |
| Planmodell, Migrationen und lokale Bibliothek | [planning.ts](../../src/coach/planning.ts), [storage.ts](../../src/coach/storage.ts) |
| Ausarbeitung, lokale Streckenrechnung und KI-Vorschläge je Serie | [TrainingEditor.tsx](../../src/coach/TrainingEditor.tsx), [LivePlan.tsx](../../src/coach/LivePlan.tsx), [series.ts](../../src/coach/series.ts), [interpretation.ts](../../src/coach/interpretation.ts) |
| Allgemeine KI-Ideen und Server-Actions | [CoachChat.tsx](../../src/coach/CoachChat.tsx), [coach.ts](../../convex/coach.ts) |
| Druck, Formate und lokalisierte Darstellung | [CoachDocuments.tsx](../../src/coach/CoachDocuments.tsx), [exports.ts](../../src/coach/exports.ts), [coach.css](../../src/styles/coach.css) |
| Regressionen für Planung, Kalender, Migration und Text | [coach.test.ts](../../test/coach.test.ts) |

Für Änderungen an der Bedienung zusätzlich im Browser prüfen:

1. Ein ISO-Wochenjahr per Jahresbutton und eine individuelle Saison per KW-Angabe anlegen. Dieselbe Bibliothek neu öffnen und die Daten wiederfinden.
2. Highlights und gewöhnliche Termine in einer Saison eintragen. Im Makroeditor Grenzen ziehen, eine Lücke erzeugen und füllen. Mehrtägige Highlights über eine Grenze hinweg prüfen.
3. Einen Makro in Mesophasen unterteilen und speichern. Die zugehörigen Wochen öffnen. Mit einer belegten Woche erneut planen und kontrollieren, dass die Einheit erhalten bleibt.
4. Eine Saison-Planwoche anlegen. In einer Woche den angezeigten Ursprung prüfen und Einträge übernehmen. Erneut übernehmen und auf Duplikate prüfen. Eine lokale Vorlage und anschließend eine leere Vorlage setzen. Vorhandene Kalendertermine müssen dabei erhalten bleiben.
5. Eine Einheit frei benennen, ohne Uhrzeit speichern, danach in das Zeitraster ziehen und verlängern. Beim Wechsel in die Ausarbeitung muss der Eintrag mitsamt Zeit und Dauer erhalten bleiben.
6. Ein Training mit einer einfachen Serie und einer offenen Passage speichern. Vorschau, Ausdruck und Wiederöffnung vergleichen. KI-Verhalten bei verspäteter oder fehlerhafter Antwort mit simuliertem Backend prüfen.
7. Eine ältere und eine aktuelle JSON-Sicherung importieren. Zeiträume, Einheiten, Planwochen und bestätigte Streckenlesarten prüfen. Einen ungültigen Import mit einer bestehenden Bibliothek testen.
8. Planbaum, Kalenderhorizontal-Scroll und Dialoge auf Smartphonebreite sowie mit Tastatur bedienen.

## Fachliche Grundlagen

Die Trainingswerkstatt bildet Zeiträume und Entscheidungen ab. Zykluslängen und Tapering sind editierbare Planungshilfen. Die Vierwochen-Grenze für vorgeschlagene Grundlagenblöcke ist eine Produktentscheidung. Die Größenordnung des Taperings orientiert sich an einer [Meta-Analyse zum Ausdauersport](https://pmc.ncbi.nlm.nih.gov/articles/PMC10171681/).

Konkrete Trainingsrealität und ausdrücklich gesetzte Ziele haben Vorrang. Schwimm-BZ 1–8 stammen aus dem Schwimmtraining. Für Rettungssport sind die jeweiligen Verbandsunterlagen und Angaben der Trainerin oder des Trainers maßgeblich. KI dient zur Strukturierung und soll fehlende Disziplinen, Regeln, Geräte, Distanzen oder Sicherheitsvorgaben offenlassen.

### Referenzseiten

- [Schwimmlexikon: Jahrestrainingsplan](https://schwimmlexikon.de/jahrestrainingsplan/) – mittelfristige Planung eines Trainings- und Wettkampfjahres; Nachwuchs-Gruppenplan und individuelle Planung sind unterschiedliche Kontexte.
- [Schwimmlexikon: Makrozyklus](https://schwimmlexikon.de/makrozyklus-maz/) – längerer Abschnitt, im Schwimmen häufig 6–15 Wochen; mehrere Modelle.
- [Schwimmlexikon: Mesozyklus](https://schwimmlexikon.de/mesozyklus-mez/) – mittelfristiger, einem Makrozyklus zugeordneter Abschnitt mit mehreren Mikrozyklen.
- [Schwimmlexikon: Mikrozyklus](https://schwimmlexikon.de/mikrozyklus/) – abgeschlossene Einheit mit bestimmtem Inhalt; im Schwimmen häufig Woche oder 3–4 Tage.
- [Schwimmlexikon: Trainingseinheit](https://schwimmlexikon.de/trainingseinheit-te/) – zeitlich, inhaltlich und organisatorisch zusammenhängendes Ganzes; Ziele werden aus übergeordneten Plänen abgeleitet.
- [Schwimmlexikon: Wochentrainingsplan](https://schwimmlexikon.de/wochentrainingsplan/) – Wochenbelastung und Verteilung der Einheiten sollen ausreichende Erholung berücksichtigen.
- [Schwimmlexikon: Belastungszone](https://schwimmlexikon.de/belastungszone/) – erklärt die Schwimm-BZ-Systematik und weist auf Modellgrenzen und unterschiedliche Führungsgrößen hin.
- [Schwimmen-BW: Belastungszonen und Trainingsbereiche (PDF)](https://www.schwimmen-bw.de/images/schwimmen/Dokumente/Belastungszonen_und_Trainingsbereiche.pdf) – detaillierte Schwimm-Referenz, keine Rettungssport-Zuordnung.
- Kurt Wilke und Ørjan Madsen, *Wege zum Topschwimmer. Band 2: Aufbau- und Anschlusstraining*, Hofmann, 2015, ISBN 978-3-7780-8820-3. [KIT-Bibliothekskatalog](https://katalog.bibliothek.kit.edu/bib/980631)
- Für Regelstand und Wettkampfbezug die für den konkreten Wettbewerb geltenden Unterlagen prüfen. Die DLRG verweist auf nationale und internationale Regelwerke sowie Klarstellungen. [DLRG-Rettungssport und Regelwerke](https://www.dlrg.de/mitmachen/rettungssport/informationen/)

Frühere Ist-Erfassungen werden nicht mehr verwendet und beim Import oder erneuten Speichern nicht übernommen.
