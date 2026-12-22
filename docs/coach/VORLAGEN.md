# Welche Vorlagen die Trainingswerkstatt weiterbringen

Vergleich der fünf Typst-Vorlagen in `trainerausbildung/formulare/trainingsplanung/vorlagen/`, des Jahresdiagramms, der lokalen [Personal-Training-Formulare](../../training/README.md) und der tatsächlich verwendeten Dateistrukturen. Die Beispiele hier sind fiktiv. Personenbezogene Inhalte gehören weder in Beispieldaten noch in Tests.

## 1. Den gemeinsamen Ablauf nur einmal schreiben

**Erste Priorität ist die Einheit.** Im Schwimmplan ist die Strecke eine Eigenschaft einer Serie. In der Trainingsplan-Vorlage stehen Belastungszone, Inhalt, Pause, Strecke und laufende Summe nebeneinander. In den allgemeinen Übungsplänen kommen auch reine Textzeilen vor. Der bestehende Texteditor bleibt der Haupteinstieg. Ein Coach kann eine komplette Einheit schreiben oder einfügen und sofort speichern. Formatierung ist freiwillig.

### Textplan als Eingabe

Beispiel für einen eingefügten Plan:

```text
Einschwimmen
200 m locker

Hauptteil
4x50 m Technik, 20 s Pause
Startübungen nur begleitet

Abschluss
100 m locker
```

Die Live-Vorschau zeigt die erkannten Zeilen und die Rechnung direkt beim Text. Nur eindeutige Meterangaben am Zeilenanfang vorschlagen. Schreibweisen wie „4x50 m“, „4 × 50 m“ und „4 x 50m“ gleich behandeln. Pausen, Überschriften, Kommentare und bereits notierte Summen nicht addieren. Bei verschachtelten Serien oder fehlender Maßeinheit die Stelle zur Prüfung anbieten. Unklare Aufgaben bleiben vollständig erhalten.

| Beispiel | Beitrag zur Strecke | Laufender Stand |
|---|---:|---:|
| 200 m · Einschwimmen | 200 m | 200 m |
| 4 × 50 m · Technik, Pause 20 s | 200 m | 400 m |
| Aufgabe mit offenem Umfang, nur begleitet | offen | 400 m bekannt |
| 100 m · Abschluss | 100 m | 500 m bekannt |

- Beim Hinzufügen genügen Aufgabe und gegebenenfalls Meter. Anzahl ist mit 1 vorbelegt. Pause, BZ, Detailzeilen und „nur begleitet“ stehen bei Bedarf zur Verfügung. Keine Pflichtzone.
- Die Summe folgt aus den ausdrücklich erfassten Zahlen. „4 × 50“ ohne Maßeinheit bleibt ungeklärt. Zeiten, Pausen, Kilogramm und Wiederholungen ohne Strecke fließen nicht in die Meterzahl ein.
- Begleitung und Umfang sind voneinander unabhängig. Die vorhandenen Dateien koppeln sie teilweise. Beim Import bleibt ein fehlender Umfang offen. Eine explizite Distanz darf durch eine Markierung nicht verschwinden.
- Bei offenen Strecken die bekannte Teilsumme benennen. Bei ausschließlich offenen Angaben „Umfang offen“ anzeigen. Den geplanten Zielumfang zum Vergleich stehen lassen. Die berechnete Summe ist kein Ist-Wert.
- In der gemeinsamen Fassung die Begleitung ausdrücklich kennzeichnen. In einer Fassung zum selbstständigen Training diese Aufgaben auslassen, auf die Auslassung hinweisen und die Summe neu berechnen. Die Originaleinheit bleibt erhalten.

**Umgesetzt für die Texteingabe** Der Originaltext bleibt die einzige bearbeitbare Quelle. Tabellenansicht und Rechnung werden daraus abgeleitet. Nach jeder Änderung neu berechnen. Einen geprüften Wert nur auf ausdrücklichen Wunsch als geplanten Umfang übernehmen. Eine spätere Schreibhilfe könnte eine normale Textzeile erzeugen. Das Speichern, Drucken und Wiederöffnen funktioniert auch ohne Erkennung.

## 2. Bestehende Dateien nutzbar machen

Die beiden Trainingsformate sind bereits in diesem Repo dokumentiert und werden außerhalb der App verwendet. Ihre Typst-Dateien sind gute Referenzen für Ausgabe und Prüffälle. Der Browser braucht dafür keinen Typst-Compiler.

| Quelle | Abbildung in der App | Besondere Prüfung |
|---|---|---|
| [schwimmplan.typ](../../training/forms/schwimmplan.typ) | `serien[]` mit `aufgabe`, `anzahl`, `meter`, `details[]`, `nur_begleitet` | Fehlende Anzahl bedeutet einmal. Offene Strecke nie als null ausgeben. Reihenfolge und Details erhalten. |
| [session.typ](../../training/forms/session.typ) | `uebungen[]` als Text oder Objekt mit `uebung`, optional `umfang`, `hinweise`, `nur_begleitet` | Auch gemischte Listen lesen. Freien Umfang nicht automatisch in Meter zerlegen. |
| Beide Formate | `datum`, `dauer`, optional `ziel` | Datum prüfen, Dauer separat von Strecke behandeln. `name` nur in der lokalen Vorschau zur Zuordnung verwenden. |
| [langhantel.typ](../../training/forms/langhantel.typ) | Eine Quelle für Plan, Material und Protokoll | Das Ausgabeprinzip übernehmen. Konkrete Lasten und Steigerungen bleiben außerhalb allgemeiner Vorschläge. |

**Importweg** Eine ausgewählte lokale Datei erkennen, Art und Umfang anzeigen, Zielvorhaben wählen und als neue Einheit bestätigen. Vorhandene Vorhaben-Sicherungen über den bisherigen Weg öffnen. Bei unbekannter Struktur, etwa Rechnungsdaten, abbrechen. Keine ganze Klientenablage einlesen. Nur erfundene Testdateien verwenden. Bei einem Export in das ältere Format vor nicht darstellbaren Inhalten warnen und die Originalplanung erhalten.

## 3. Woche und Saison auf einen Blick

**Wochentrainingsplan.typ** zeigt Montag bis Sonntag, Früh und Spät sowie Platz für Notizen. Hier lohnt sich zuerst ein eigener Wochen-Ausdruck aus der gewählten Woche. Aktuell gehört die Druckausgabe zum ausgewählten Planknoten. Die Woche kann mehrere Mikrozyklen umfassen. Deshalb die sichtbaren Einheiten der Woche verwenden, auch noch nicht zugeordnete. Datum, kurzer Titel und Menge genügen. Freie Tage sichtbar lassen. Uhrzeit oder Tagesabschnitt erst bei Bedarf ergänzen. Unbekannte Zeiten nicht willkürlich auf Früh und Spät verteilen. Drei Einheiten am Tag müssen ebenfalls Platz finden. Am Telefon die Liste behalten.

**Jahrestrainingsplan.typ** und `assets/diagramme/Jahrestrainingsplan-diagramm.svg` zeigen Zieltermine, Makros, Mesos und Umfang je Einheit auf einer Achse. In der Saisonansicht zwei kompakte Zeilen für Makros und Mesos mit durchgehenden Markierungen der Zielwettkämpfe anbieten. Ein Klick öffnet den bestehenden Plan. Die Achse beginnt am tatsächlichen Saisonstart und darf über Silvester reichen. Das statische Diagramm mit fester Skala eignet sich als Anschauung.

Die Mengengrafik erst ergänzen, wenn Umfang je Einheit zuverlässig vorliegt. Wochenrichtwerte separat anzeigen. Lücken sind unbekannte Werte. Unterschiedliche Maße brauchen getrennte Reihen. Ein Zielwettkampf und eine Hallensperre brauchen verschiedene Markierungen.

## Empfohlene Reihenfolge und Abnahme

1. **Wochenblatt aus der sichtbaren Woche** als unabhängige kleine Verbesserung. Test mit zwei Mikrozyklen, einem freien Tag, einem Ausfall, zwei Einheiten am Freitag und einer persönlichen Anpassung. Der Gruppenausdruck enthält beide Termine und keine persönlichen Felder.
2. **Gemischte Einheit und Summen** sind für Textpläne umgesetzt. Begleitungsregeln bleiben offen. Das Beispiel oben muss nach Bearbeitung, Kopie, Sicherung und erneutem Öffnen dieselbe Reihenfolge und Teilsumme liefern.
3. **Lokaler Import beider Trainingsformate** einschließlich Vorschau und Begleitungskennzeichnung. Eine unbekannte Datei verändert kein Vorhaben.
4. **Gemeinsame Jahresachse** mit Zielwettkämpfen und beiden Zyklusebenen. Die Mengengrafik folgt separat.
