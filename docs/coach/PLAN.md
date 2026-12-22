# Trainingswerkstatt vereinfachen

Produkt- und Umsetzungsplan für `/coach` · Vorschlag vom 20.12.2026

Die [Produktgrundlage](README.md) bleibt maßgeblich. Dieser Plan beschreibt die nächste Iteration. Die Befunde stammen aus dem Code und den bestehenden Tests. Die angenommene Nutzungshäufigkeit und die Bedienziele müssen wir mit Trainern prüfen.

### Stand nach der ersten Umsetzung

Die drei Einstiege, zwei Arbeitsansichten, gemeinsame Termineingabe, Zuordnung einzelner Trainings und Wochenvorschläge über Zyklusgrenzen sind umgesetzt. Die [README](README.md) beschreibt die Bedienung und Sicherungsversion 4. Die folgenden Etappen sind die ursprüngliche Planung. Der Vergleich mit Trainern, eine gemeinsame Personenverwaltung und digitale Zusammenarbeit sind weiter offen.

## 0. Was muss der Trainer überhaupt entscheiden?

**Die App soll aus wenigen bekannten Tatsachen einen brauchbaren nächsten Planungsschritt machen.** Zuerst klären, was der Trainer erreichen möchte. Wer Freitag trainiert, braucht eine Einheit. Wer einen Monat organisiert, braucht verfügbare Tage. Wer eine Saison auf einen Wettkampf ausrichtet, braucht einen Zeitraum und den Wettkampftermin. Das sind drei Einstiege in dieselben Daten. Eine vollständige Saison ist keine Voraussetzung für die ersten beiden Aufgaben.

Diese Grundentscheidungen haben Vorrang vor den folgenden Layoutvorschlägen. Auch ein ausgeblendetes Formular kann fachlich überflüssig sein.

### Ein Termin, zwei unabhängige Fragen

Ein **Fixpunkt** ist im bisherigen Konzept ein feststehender Termin, etwa ein Trainingslager oder eine Hallensperre. Ein **Höhepunkt** ist ein ausgewählter Wettkampf, auf den die Saisonplanung ausgerichtet wird. Die Begriffe überschneiden sich. Eine Meisterschaft kann beides sein. Ein Testwettkampf hat ein festes Datum, ohne dass der Trainer die Saison darauf ausrichten möchte. Eine Hallensperre betrifft die Verfügbarkeit, ohne ein sportliches Ziel zu sein.

**Entscheidungsvorschlag** Eine Liste „Termine“, eine Aktion „Termin hinzufügen“. Die Wörter „Fixpunkt“ und „Höhepunkt“ entfallen als getrennte Eingabekategorien. Entscheidend sind zwei unabhängig änderbare Folgen.

1. Soll die Saison auf diesen Wettkampf ausgerichtet werden? Nur dann beeinflusst er die vorgeschlagenen Wettkampfphasen.
2. Soll die App an diesen Tagen reguläres Training vorschlagen dürfen? Diese Entscheidung betrifft die Terminverteilung. Manuelle Einträge bleiben möglich.

| Auswahl beim Anlegen | Saison darauf ausrichten | Reguläres Training vorschlagen | Konkreter Nutzen |
|---|---|---|---|
| Wettkampf | Erst nach Auswahl „Saison darauf ausrichten“ | Standardmäßig aus | Ein Testwettkampf bleibt im Kalender, ohne einen neuen Aufbau auszulösen. |
| Trainingsausfall | Aus | Aus | Die gesperrte Halle bleibt bei der Verteilung frei. |
| Sonstiger Termin | Aus | An | Ferienbeginn oder Meldeschluss bleiben sichtbar, der Plan läuft weiter. |

Die Tabelle ist die Entscheidungslogik, kein Formular mit zwei zusätzlichen Pflichtfragen. Im Alltag genügen Art, Bezeichnung und Datum. Bei „Trainingsausfall“ genügt das Datum mit vorbelegtem Titel. Nur bei Wettkämpfen die Ausrichtung anbieten. Die Verfügbarkeit lässt sich direkt am Termin ändern. Ein Trainingslager kann so die regulären Vereinszeiten blockieren und eigene Einheiten enthalten. Eine Sperre nur für A gehört in As Anpassung. Bei mehreren Einheiten am Tag eine Teilsperre manuell prüfen, solange keine Zeitfenster modelliert sind.

**Technische Konsequenz** Heute behandeln [Wochenvorschläge](../../src/coach/quickPlanning.ts) datierte Kalendereinträge pauschal als belegt. Auch die [Saisonableitung](../../src/coach/periodization.ts) kann eine Aufbaugrenze wegen eines mehrtägigen allgemeinen Termins verschieben. Ein bloßer Hinweis darf künftig weder Tage blockieren noch Phasengrenzen verschieben. Dazu die Bedeutung strukturiert am Termin speichern und in beiden Berechnungen verwenden. Eine Umbenennung der Felder reicht dafür nicht.

### Welche Informationen lohnen sich?

| Angabe | Entscheidung für die erste Fassung | Wann sie wirklich etwas ändert |
|---|---|---|
| Name, Gruppe, Sport | Eine Bezeichnung genügt zum Start, etwa „Jugend A“. Gruppe und Sport später ergänzen. | Getrennte Angaben helfen beim Filtern und beim Abgleich von Vorlagen. Zwei leere Angaben belegen keine Übereinstimmung. |
| Saisonbeginn und -ende | Nur für „Saison aufteilen“ erforderlich. Keine Laufzeit ungefragt festlegen. | Die Grenzen bestimmen, welchen Zeitraum die App verteilen darf. |
| Saisonziel | Aus dem Startformular entfernen. Im Saisonplan optional „Was wollen wir verbessern?“ | „Staffelwechsel stabilisieren“ hilft bei der inhaltlichen Auswahl. Die lokale Aufteilung rechnet auch ohne diesen Text. „Meisterschaft im Mai“ muss niemand als Ziel wiederholen. |
| Wettkampfende | Ein Datum als Standard. „Mehrere Tage“ öffnet „Bis“. Vorhandene Spannen direkt anzeigen. | Der Übergang beginnt frühestens nach dem letzten Wettkampftag. Für eine Gruppe, die nur Samstag startet, zählt ihr relevanter Zeitraum. |
| Wettkampf ohne Datum | Als offene Notiz bzw. undatierten Termin behalten. | Erst mit Datum in der Saison verankern. Keine erfundene Wettkampfphase. |
| Trainingstage und Anzahl | Wer Mo, Mi und Fr wählt, erhält drei Vorschläge pro voller Woche. Anzahl nur bei Abweichung oder flexiblen Tagen fragen. | „Zweimal an drei möglichen Tagen“ ist eine echte zusätzliche Entscheidung. Doppeltermine bleiben manuell möglich. |
| Umfang, Einheit, Intensität | Erst bei konkreter Mengenvorgabe erfassen. Einheit zusammen mit der Zahl verlangen, leere Werte zulassen. | Wochenrichtwert und Einzelmenge getrennt halten. Eine Schwimmzone bleibt freiwillig. |
| Phasenanzahl, Vorbereitungsdauer, Übergang, Rhythmus | Erst in der Vorschau bearbeiten. Keine Vorgaben als Trainerentscheidung ausgeben. | Trainer korrigieren den sichtbaren Zeitraum, wenn der Vorschlag nicht passt. |
| Wettkampfvorschläge aus dem Katalog | Erst unter „Wettkampf auswählen“ öffnen. | Ein übernommener Termin wird erst durch ausdrückliche Auswahl zum Zielwettkampf. Quelle und bekannte Laufzeit bewahren. |
| Rahmenbedingungen | Als optionale Notiz am passenden Plan. Konkrete Ausfälle als Termin erfassen. | Aus „mittwochs wenig Platz“ folgt keine automatische Sperre. |

**Das Saisonziel darf fehlen.** Es gibt auch den umgekehrten Fall. Eine Nachwuchsgruppe kann ein klares Entwicklungsziel und keinen Zielwettkampf haben. Dann bleibt das Ziel sichtbar und der Aufbau offen. Bei neuen Unterplänen das Saisonziel als Kontext anzeigen. Einen eigenen Schwerpunkt erst speichern, wenn der Trainer ihn festlegt. So steht nicht derselbe Satz in jeder Einheit. Bereits gespeicherte Ziele bleiben erhalten.

**Das Wettkampfende darf im Normalfall unsichtbar sein.** Beispiel Freitag bis Sonntag. Wird nur Freitag gespeichert, kann die App bereits Samstag den Übergang beginnen und wieder reguläre Einheiten vorschlagen. Deshalb die Mehrtagesfunktion erhalten. Bei einer Vorlage mit bekanntem Ende immer die ganze Spanne zeigen. Eine Verkürzung erfordert eine bewusste Änderung. Ist der letzte Tag noch unbekannt, bleibt das eingetragene Datum die vorläufige Planungsgrundlage.

### Wie viel Hierarchie braucht der Einstieg?

Der Zeitbaum bleibt für ausgearbeitete Pläne die Hauptnavigation. Für eine einzelne Freitagsausarbeitung haben drei unbenannte Zwischenzyklen keinen eigenen Nutzen. **Vorschlag für die fachliche Vereinfachung** Eine Einheit darf zunächst direkt beim Vorhaben als „Noch nicht zugeordnet“ liegen. Sie erscheint bei bekanntem Datum in der Woche. Erst wenn eine passende Gliederung existiert, schlägt die App eine Zuordnung vor. Die Einheit behält ihre Identität, Ausarbeitung und Anpassungen. Keine Kopie beim Einordnen.

Vor Umsetzung prüfen, wie Import, Baum, Kalender, Ableitung, Löschen und Export mit unzugeordneten Einheiten umgehen. Bis diese Fälle abgedeckt sind, den bestehenden geführten Weg erhalten. Keine versteckten Platzhalterzyklen erzeugen. Das ist die größte vorgeschlagene Änderung am bisherigen Fachmodell und getrennt von der Formularreduktion zu erproben.

### Vier Gegenproben vor dem Umbau

1. **Nur Freitag steht fest.** Kann ich die Einheit schreiben, ohne eine Saisonlänge, ein Ziel oder einen Wettkampf zu erfinden?
2. **Nachwuchs ohne Wettkämpfe.** Kann ich ein Entwicklungsziel verfolgen, regelmäßig trainieren und eine Woche wegen Hallenschließung auslassen?
3. **Drei Wettkämpfe, einer zählt für den Aufbau.** Bleiben alle drei sichtbar, während nur der ausgewählte Wettkampf eine Wettkampfphase erzeugt? Ändert das Entfernen der Markierung ausschließlich den neuen Vorschlag?
4. **Derselbe Samstag, zwei Gruppen.** A startet bei der Meisterschaft, B trainiert regulär. Bleibt B unbeeinflusst? Verschiebt eine nachträgliche Verlängerung bis Sonntag nur die Vorschau der betroffenen Gruppe, bis der Coach bestätigt?

### Reihenfolge der Produktentscheidungen

Vor dem Umbau der Navigation zuerst die vier Fälle mit einer einfachen Formularskizze durchgehen. Dann die risikoarmen Kürzungen umsetzen (Saisonziel, Enddatum, doppelte Häufigkeitsangabe, Terminkatalog). Anschließend die Terminlogik mit Import alter Daten und Vorschautests ändern. Zuletzt den direkten Einstieg ohne Zyklen als eigene Modelländerung bewerten. Alte Texte nie anhand des Namens automatisch zum Zielwettkampf machen. Alte Sperrwirkungen bis zur Prüfung erhalten und importierte Zeitspannen verlustfrei sichern.

## 1. Entscheidung für den Alltag

**Ein Trainer öffnet seine Gruppe, sieht das nächste Training, arbeitet es aus, nimmt es mit ans Becken und hält danach fest, was tatsächlich passiert ist.** Beim nächsten Öffnen hilft ihm dieser Rückblick, die nächste Einheit zu planen. Diesen Ablauf zuerst vollständig und schnell machen.

Die zweite Aufgabe ist die langfristige Steuerung. Eine Trainerin kann jederzeit erklären, warum eine Einheit gerade hier steht, welche Phase läuft und welcher Wettkampf folgt. Wer eine Saison aufbaut, braucht dafür weiter den vollständigen Zeitbaum.

Daraus ergeben sich zwei Arbeitsansichten **Woche** und **Plan**. Die Einheit ist derselbe bearbeitbare Plan in beiden Wegen. Die Woche ist eine Sicht auf datierte Einheiten, keine weitere Ebene im Baum. Vorhaben bleiben die Auswahl davor. Keine zusätzliche Startseite.

### Was im ersten Schritt wirklich wegfällt

| Heute | Vorschlag | Warum |
|---|---|---|
| Fünf gleichrangige Reiter | Woche und Plan. Druck am geöffneten Inhalt, KI im jeweiligen Editor | Beim Wechsel aus der Woche muss klar sein, auf welchen Plan sich die Aktion bezieht. |
| Phasen als Reihe großer Schaltflächen über der Wochenliste | Eine Zeile mit aktuellem Schwerpunkt und nächstem relevanten Termin. Phasenwechsel am betreffenden Tag markieren | Auf dem Telefon soll die nächste Einheit sofort erreichbar sein. |
| Planbaum auch neben der Woche | Baum links im Plan, aus der Woche mit einem Schritt erreichbar. Mobil als einblendbare Navigation | Den Baum zum Navigieren erhalten und der Tagesarbeit mehr Platz geben. |
| Rahmen, Kalender, leere Anpassungskarte und Bearbeitung auf vielen Ebenen | Pro Ebene eine Hauptfläche. Leere optionale Bereiche auf eine Aktion reduzieren | Vorhandene Anpassungen bleiben sichtbar. Leere Formulare beanspruchen keinen Platz. |
| JSON im Kopf jedes Vorhabens und in der Bibliothek | Sicherung im Vorhabenmenü und in der Bibliothek. Bei Speicherfehler sofort sichtbar | Sicherung und Gruppenausgabe haben unterschiedliche Empfänger. |
| Zweig kopieren und löschen neben dem Titel | Ins Menü des gewählten Knotens, Löschen getrennt und mit Angabe der Folgen | Änderungen an ganzen Zweigen sind selten und folgenreich. |
| Allgemeine Aktion „Unterpläne anlegen“ | Konkrete nächste Ebene nennen, etwa „Mikrozyklen planen“ | Der Trainer sieht das Ergebnis vor dem Klick. |
| Eigene KI- und Dokumentenbereiche | Werkzeuge erst am passenden Inhalt öffnen. Unkonfigurierte Dienste ausblenden | Der vollständige Kernablauf funktioniert lokal. |

Erst die neuen Zugänge bereitstellen, dann die alten entfernen. Keine vorhandenen Planwerte, Exportformate oder Importwege streichen. Wenn eine Funktion keinen belegbaren Platz im Hauptablauf hat, kommt sie zunächst ins Kontextmenü. Ihre endgültige Entfernung braucht eine eigene Entscheidung.

## 2. Die Oberfläche in drei Situationen

**Woche am Montag** – Beispiel mit fiktiven Daten

```text
Vereinsgruppe A                       Woche | Plan    ⋯
11.–17. Januar 2027                      ‹  Heute  ›
Grundlagen · nächster Wettkampf 6. Februar      ›
Mo 11.   Technik             Plan vorhanden
Mi 13.   Halle geschlossen
Fr 15.   Gruppentraining     Ausarbeiten            ›
Sa 16.   Kraft               2 Anpassungen          ›
                                        + Einheit
```

Der Zustand entscheidet über die hervorgehobene Aktion. Bei einer offenen kommenden Einheit führt die Zeile direkt in den Text. Bei fertigem Text öffnet sie die lesbare Fassung. Bei fehlenden Terminen erscheint „Woche vorbereiten“. Ein vorhandener Text bedeutet nur, dass Text vorliegt.

**Einheit am Becken** – zuerst Gruppe, Datum, Titel, Ziel und gegebenenfalls Umfang. Dann der lesbare Ablauf über die verfügbare Breite. Direkt erreichbar sind Bearbeiten, Drucken und vorhandene persönliche Anpassungen mit Anzahl. Persönliche Details erst bewusst öffnen. Oben führt „Zurück zur Woche“ zum ursprünglichen Freitag. In der Planansicht bleibt der Kalenderpfad erhalten.

**Saison am Schreibtisch** – links der Baum mit geöffnetem aktivem Zweig. Rechts der kompakte Pfad, Ziel und Zeitraum, darunter die Zeitachse mit Höhepunkten und direkt untergeordneten Zyklen. Ein Klick öffnet den Zyklus. „Rahmen bearbeiten“ bündelt die seltenen Einstellungen. Ohne Kinder steht die passende Ableitung im Vordergrund. Bei vorhandenen Kindern steht die Zeitachse im Vordergrund.

## 3. Use Cases und Abnahme

P0 bildet den wiederkehrenden Arbeitsablauf. P1 verbessert die gelegentliche Planung und Übergabe. P2 setzt neue fachliche Entscheidungen voraus. Bereits vorhandene Funktionen bleiben auch bei niedrigerer Priorität erreichbar.

### U1 · Zum ersten Mal planen (P0)

- **Situation** Eine ehrenamtliche Trainerin kennt die Gruppe und den nächsten Freitag. Die Saison ist noch offen.
- **Heute** Ein Name genügt, doch der Dialog zeigt bereits Planebene, Sport, Daten, Ziele, Höhepunkte und Fixpunkte. Bis zur einzelnen Einheit sind ohne Entwurf mehrere Ebenen nötig.
- **Vorschlag** Im leeren Zustand „Vorhaben anlegen“, daneben Import und Beispiel. Name genügt, Saison ist vorbelegt. „Erstes Training planen“ fragt nach Datum und Titel. „Saison planen“ öffnet die ausführlichen Angaben. Mehrjahresplanung bleibt beim Anlegen wählbar.
- **Zuordnung** Bei genau passendem Mikrozyklus den Zielplan anzeigen. Bei Mehrdeutigkeit auswählen lassen oder die Einheit zunächst unzugeordnet speichern. Die Voraussetzungen dafür stehen in Abschnitt 0.
- **Abnahme** Vom leeren Browser zur gespeicherten Freitagsausarbeitung ohne Zykluswissen. Nach Neuladen ist die Einheit auffindbar. Eine zweite Einheit im selben Kontext erzeugt keine Platzhalter. Spätere Saisonplanung bietet bestehende Einheiten zur bewussten Zuordnung an.

### U2 · Zwei Gruppen und die nächste Woche (P0)

- **Situation** Der Trainer bereitet Gruppe A für nächste Woche vor, öffnet Freitag und kehrt zurück. Danach wechselt er zu B.
- **Heute** Der Wochenversatz liegt lokal in [WeeklyOverview](../../src/coach/WeeklyOverview.tsx). Beim Verlassen wird die Ansicht ausgehängt. Beim Wiederöffnen startet sie bei null.
- **Vorschlag** Wochenbeginn, Herkunft und zuletzt fokussierte Einheit pro geöffnetem Vorhaben halten. „Heute“ springt gezielt zurück. Bei einer rein zukünftigen Saison den ersten geplanten Zeitraum anbieten. Bei abgeschlossener Saison zum letzten Zeitraum führen. Undatierte Einheiten über „Ohne Termin (n)“ erreichbar halten.
- **Abnahme** Freitag → Bearbeiten → Speichern → Woche erhält Datum, Zeile und Tastaturfokus. Gruppe B zeigt nur ihre Daten. Bei einer Kalenderwoche ohne Einheiten ist erkennbar, ob Termine fehlen oder die Saison außerhalb liegt.

### U3 · Eine Woche ergänzen (P0)

- **Situation** Drei Trainingsgelegenheiten, Montag bereits geplant, Mittwoch gesperrt, Freitag frei. Donnerstag beginnt ein neuer Mikrozyklus.
- **Heute** [planningContext](../../src/coach/quickPlanning.ts) sammelt Einheiten des ganzen Vorhabens, wählt aber einen bevorzugten Zielzyklus. Die Vorschau arbeitet in diesem einen Zeitraum. Die ausgewählte Woche kann daher mehr zeigen, als die Aktion bearbeitet.
- **Vorschlag** Termine und gültige Zielzweige pro Tag ermitteln. Die Wochenvorgabe für dieselbe Gruppe und denselben Sport einmal berücksichtigen. Vorhandenes mitzählen. Nur freie passende Tage vorschlagen. Bei mehreren möglichen Eltern die Auswahl am betroffenen Termin verlangen. Bei fehlender Vorgabe zuerst Tage wählen lassen.
- **Vorschau** „1 vorhanden · 1 neu · 1 offen“. Freitag zeigt den richtigen Mikrozyklus. Mittwoch nennt den Hinderungsgrund. Keinen Ersatztermin außerhalb der gewählten Tage erfinden. Neue und bestehende offene Einheiten unterscheiden. Ein bewusst zweites Training am selben Tag bleibt manuell möglich.
- **Abnahme** Nur Freitag wird ergänzt. Montag bleibt unverändert. Wiederholen erzeugt keine Dublette. Abbrechen schreibt nichts. Rückgängig entfernt die gesamte bestätigte Änderung in einem Schritt. Eine einmalige Änderung der Tage ändert die Standardwoche nur auf ausdrückliche Auswahl.

### U4 · Vorwoche nutzen und die Einheit schreiben (P0)

- **Situation** Freitag ähnelt der Vorwoche. Zwei Einheiten am damaligen Freitag kommen als Vorlage infrage.
- **Heute** Die Wochenübernahme nimmt per `.find` den ersten passenden Text. In der Vorschau gibt es ein Textfeld, in der Einheit den ausführlichen Editor.
- **Vorschlag** Einen eindeutigen Treffer mit Titel und Datum anbieten. Bei mehreren Treffern Quelle auswählen. Nur gemeinsame Ausarbeitung in einen leeren Entwurf übernehmen. Für größere Änderungen denselben [TrainingEditor](../../src/coach/TrainingEditor.tsx) verwenden. Gliederung, Listen und Tabellen auf Wunsch. Beim Schreiben immer einen klaren Speicherweg zeigen.
- **Abnahme** Keine automatische Übernahme persönlicher Felder oder alter Termine. Freitext bleibt vor Bestätigung prüfbar. Vorhandenen Text nie still ersetzen. Vorschau, erneutes Öffnen und Ausdruck erhalten dieselbe Gliederung.

### U5 · Innerhalb einer Gruppe abweichen (P0)

- **Situation** A hat zusätzlich Kadertraining und erhält einen kürzeren Hauptteil. B arbeitet bei gleichem Umfang an einem anderen Schwerpunkt.
- **Vorschlag** Aus der gemeinsamen Einheit „Anpassung hinzufügen“. Name und mindestens eine Änderung genügen. Gemeinsamen Bezug direkt daneben zeigen. Umfang mit Maß, Intensität und Notiz einzeln optional lassen. Übergeordnete Vorgaben als Herkunft anzeigen, nur lokal speichern. Externen Anlass vorerst als persönliche Notiz erfassen.
- **Abnahme** A ändern und B entfernen. Gruppentext und Gruppenumfang bleiben gleich. Beim Wechsel in die nächste Einheit erscheint keine still kopierte Abweichung. Gleiche Namen in zwei Vorhaben lösen keine automatische Verknüpfung aus. Keine Addition externer Lasten.

### U6 · Mitnehmen (P0)

- Eine Vertretung kann die ausgewählte Einheit mit Notizplatz drucken.
- Der Ausdruck zeigt den ausgewählten Titel und die Trainingsausarbeitung.

### U7 · Saison mit Wettkämpfen aufbauen (P1)

- **Situation** Eine Trainerin kennt zwei Höhepunkte, ein Trainingslager und eine Hallensperre. Ein dritter Wettkampf ist offen.
- **Vorschlag** Zeitraum zuerst, dann Termine in einer Liste mit expliziter Bedeutung. Nur bestätigte datierte Höhepunkte steuern Wettkampfphasen. Gesperrte Tage blockieren Vorschläge. Ein reiner Hinweis blockiert keinen Tag. Unklare Alttermine konservativ wie bisher behandeln, bis sie eingeordnet sind. Zeitfenster und erste zwei Wochen optional.
- **Vorschau** Zuerst Makros mit den Höhepunkten, darunter nur die Mesos des ausgewählten Makros. Namen und Grenzen direkt ändern. Bei Neuberechnung betroffene manuelle Änderungen zeigen. Bei bestehender Gliederung eine Kopie anbieten und genau ausweisen, welche Einheiten übernommen werden.
- **Abnahme** Beide Wettkämpfe sind vollständig abgedeckt, das offene Datum bleibt erhalten. Ohne Höhepunkte funktioniert ein offener Aufbau. Eng benachbarte Termine, Jahreswechsel und ein zu kurzer Zeitraum führen zu prüfbaren Vorschlägen oder einem konkreten Konflikt. Keine starre Zahl an Zyklen.

### U8 · Vom Mehrjahresziel bis zum Training navigieren (P1)

- **Situation** Ein erfahrener Trainer prüft die Phase vor einem Wettkampf, plant vier Tage je Mikrozyklus und kopiert einen passenden Vorgänger.
- **Vorschlag** Pro Ebene eine Zeitachse ihrer direkten Kinder. Nachbarphasen dort erreichbar machen. Einen 10-Tage-Mesozyklus als 4 + 4 + 2 Tage vorschlagen. Beim Kopieren Quelle, neue Daten, offene Termine und ausgelassene persönliche Felder vorab zeigen. Die gewöhnliche Zweigkopie gesondert kennzeichnen, da sie heute Anpassungen mitkopieren kann.
- **Abnahme** Die Woche über einer Zyklusgrenze bleibt korrekt. Ein Tag mit zwei Einheiten bleibt vollständig sichtbar. Ein verkürzter Zielzyklus verliert keine Texte. Beim Verschieben eines Elternplans bleiben Kinder unverändert und Konflikte auffindbar. Per Kalenderpfad direkt zurück zur Saison.

### U9 · Übergeben, sichern und wiederherstellen (P0 für Datenerhalt, P1 für Komfort)

- **Situation** Ein Kollege braucht eine bearbeitbare Einheit, der Trainer selbst eine vollständige Sicherung.
- **Vorschlag** „Ausgeben“ unterscheidet ausgewählten Plan (Druck, HTML, gegebenenfalls Docs), Ausarbeitung (Markdown) und gesamten Baum (CSV, gegebenenfalls Sheets). „Vorhaben sichern“ bleibt separat und benennt die enthaltenen persönlichen Daten. JSON-Import erzeugt ein weiteres Vorhaben.
- **Abnahme** Gemeinsame Ausgabe mit Testnamen in privaten Feldern kontrollieren. Alte Formate und aktuelle Sicherung wieder öffnen. Beschädigter Import lässt vorhandene Projekte intakt. Bei Speicherfehler oder konkurrierendem Tab die eigene Fassung unmittelbar sichern können. Keine Live-Synchronisation.

### U10 · Einen Vorschlag einholen (P1)

- **Situation** Der Coach möchte den Schwerpunkt eines Mesos schärfen oder eine leere Ausarbeitung beginnen.
- **Vorschlag** „Ideen“ am ausgewählten Plan öffnet die bestehende freie Anfrage. Im Entwurf nur passende Textvorschläge anbieten. Zielplan und übermittelte allgemeine Inhalte vor der Anfrage erkennbar machen. Unterschiede einzeln bearbeiten, annehmen oder verwerfen.
- **Abnahme** Ohne KI bleibt jeder manuelle Weg vollständig. Bei Planwechsel oder zwischenzeitlicher Änderung keine veraltete Antwort anwenden. Keine automatischen Zonen, erfundenen Rettungsdisziplinen oder Regelangaben. Personenfelder bleiben ausgeschlossen. Freitext muss prüfbar sein.

### U11 · Verein, Kader und Gym gemeinsam betrachten (P2)

Eine Athletin trainiert im Verein und Kader, absolviert dieselbe gemeinsame Einheit in beiden Kontexten und zusätzlich Krafttraining. Heute die Konsequenz bei A notieren. Später eine explizit verknüpfte Person mit zeitlichen Zugehörigkeiten, Planzuweisung und tatsächlicher Teilnahme getrennt modellieren. Eine gemeinsame Einheit pro Person einmal zählen. Externe Angaben nur mit Quelle, Zeitraum, Maß und Status vergleichen. Vorher mit einem Papierprototyp prüfen, ob eine persönliche Wochenansicht die Entscheidung tatsächlich verbessert.

### U12 · Rückmeldung und Zusammenarbeit (P2)

Eine Kollegin kommentiert eine Einheit, eine Athletin meldet ihre eigene Durchführung zurück. Bis dahin gemeinsame Arbeitskopie und manuelle Übernahme nutzen. Vor digitaler Freigabe klären, wer welche Fassung sehen, kommentieren und ändern darf. Abnahmeszenario für später: A sieht die gemeinsame Vorgabe und ihre eigene Änderung, niemals die von B. Ein Scan oder Kommentar ändert keinen Plan ohne Bestätigung.

## 4. Umsetzung in überprüfbaren Etappen

| Reihenfolge | Arbeitspaket und betroffene Dateien | Fertig, wenn … |
|---|---|---|
| 0 | Ausgangszustand mit zwei lokalen Testvorhaben sichern. Wege U1 bis U9 auf Desktop und Telefon protokollieren. [Tests](../../test/coach.test.ts) um Grenzfälle erweitern. | Die gleichen Ausgangsdaten lassen sich für Vorher und Nachher importieren. |
| 1 | In [CoachPage](../../src/pages/CoachPage.tsx) Wochenzustand und Rücksprung anheben. Änderungen aus Rahmen, Anpassung und Text gemeinsam vor unbeabsichtigtem Verlassen schützen. | U2 besteht. Wechsel, Rückgängig, Löschen und Schließen verlieren keinen Entwurf unbemerkt. |
| 2 | Direkte Wege Woche → Einheit → Ausdruck → Woche bauen. [Dokumente](../../src/coach/CoachDocuments.tsx), [KI](../../src/coach/CoachChat.tsx) am Ziel öffnen. Danach Reiter und leere Karten entfernen. [Responsive Layout](../../src/styles/coach.css) anpassen. | U4 bis U6 und U9 funktionieren mit Tastatur und mobil. Alle bisherigen Werkzeuge sind erreichbar. |
| 3 | In [quickPlanning](../../src/coach/quickPlanning.ts) die Zuordnung pro Tag und in [WeeklyOverview](../../src/coach/WeeklyOverview.tsx) die Vorschau mit Ziel und Quelle umsetzen. Änderungen gemeinsam speichern. | U3 einschließlich geteilter Woche und mehrfacher Vorlage besteht. |
| 4 | [Anlage](../../src/coach/CreationDialog.tsx) aufteilen. Dieselbe Zuordnung für den Einzeleinstieg nutzen. Offene Zeiträume in [Planmodell](../../src/coach/planning.ts) und [Kalender](../../src/coach/CoachCalendar.tsx) prüfen. | U1 besteht, auch für den späteren Übergang zur Saison. Keine provisorische Parallelstruktur. |
| 5 | Saisonvorschau und Vorlagen mit der neuen Terminlogik verbessern. [Periodisierung](../../src/coach/periodization.ts), Import und Ausgabe gemeinsam prüfen. | U7, U8 und U10 bestehen. Bei neuen gespeicherten Feldern sind Migration und Rückimport getestet. |
| 6 | Vergleichstest wiederholen, ungenutzte Dopplungen entfernen, README auf den tatsächlich gelieferten Stand bringen. | Kernaufgaben werden einfacher und keine bisher mögliche Fachaufgabe fällt aus. |

**Erster Schnitt der Navigation** nach der fachlichen Vereinfachung sind Etappen 0 bis 2. Der Trainer kann eine bestehende Woche durcharbeiten, ohne den Zeitraum zu verlieren oder für die Nachbereitung einen anderen Arbeitsbereich suchen zu müssen. Dafür ist keine Änderung des Speicherformats vorgesehen.

**Nicht parallel beginnen** mit Nutzerkonten, Cloud-Plänen, Rollenverwaltung, Drive-Synchronisation, automatischer Handschrifterkennung, neuen Belastungsmodellen oder einer eigenen Statistikseite. Sie lösen keine Voraussetzung für diesen ersten Schnitt.

## 5. Prüfen, ob die Reduktion hilft

Mit einer gelegentlich trainierenden Betreuungsperson, einem erfahrenen Saisonplaner und einer Vertretung dieselben Aufgaben vor und nach dem Umbau ohne Erklärung durchführen. Für jeden Lauf Zeit, Fehlöffnungen, Rückfragen, verlorene Eingaben und Ergebnis festhalten. Keine persönlichen Echtdaten und keine externe Telemetrie verwenden.

| Aufgabe | Vorgeschlagenes Ziel |
|---|---|
| Leeres Vorhaben bis zu einer gespeicherten Einheit mit kurzem Text | Unter drei Minuten ohne Rückfrage zu Zyklusbegriffen |
| Aus geöffneter Woche eine offene Einheit bearbeiten | Eine Auswahl bis zum Eingabefeld |
| Zur ursprünglichen Woche zurück | Eine Aktion nach dem Speichern, derselbe Tag im Blick |
| Aus der Einheit drucken | Eine Aktion bis zur Druckvorschau, ohne private Felder |
| Saisonbezug erkennen | Trainer nennt Gruppe, Phase und nächsten datierten Höhepunkt korrekt, soweit vorhanden |
| Fehler beheben | Falsche Änderung rückgängig machen, ohne andere Einheiten zu verlieren |

Die Ziele sind Hypothesen. Bei einem Konflikt haben korrekte Zuordnung, sichtbare individuelle Unterschiede und Datenerhalt Vorrang vor der Klickzahl.

**Technische Abnahme je Etappe** mit Node 24 und `pnpm check`. Zusätzlich die realen Wege bei 360 px und am Desktop durchspielen, Tab-Reihenfolge, Escape, Fokus nach Dialogschluss, Druck mit mehrseitiger Tabelle, Neuladen und zweiten Tab prüfen. Die Modelltests allein decken diese Interaktionen nicht ab.

**Entscheidung nach dem ersten Test** Wenn Trainer hauptsächlich die heutige Einheit öffnen, diese innerhalb der Woche stärker hervorheben. Wenn sie regelmäßig eine ganze Woche in einem Zug schreiben, die Vorschau für mehrere Einheiten verbessern. Erst bei wiederholtem Bedarf eine weitere Hauptansicht erwägen.
