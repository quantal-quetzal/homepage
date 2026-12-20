# Felix · Personal Training

[Druckmuster mit Briefkopf in Originalgröße](brand/Druckmuster.pdf) · [Trainingsplan zum Ausdrucken](forms/Trainingsplan.pdf)

## Wortmarke

„Felix“ ist in IBM Plex Sans Condensed Regular gesetzt. Alle Buchstaben liegen als Vektorpfade vor. Die SVGs lassen sich ohne installierte Schrift skalieren. Für Stempel oder Siebdruck dem einzigen Pfad der einfarbigen Fassung die gewünschte Volltonfarbe zuweisen.

- [Waldgrün](brand/felix-ink.svg)
- [Weiß für dunkle Untergründe](brand/felix-reverse.svg)
- [Regenbogen](brand/felix-rainbow.svg)

Auf A4 steht die Wortmarke 14,5 mm breit oben rechts, neben der zweizeiligen, linksbündig gesetzten Bezeichnung „Personal Training“. Größe, Trennlinie und Farben sind in [style.typ](forms/style.typ) eingestellt.

## Trainingsplan

Die Ausgangsvorlage liegt im benachbarten Repository unter `trainerausbildung/formulare/trainingsplanung/vorlagen/Trainingsplan Vorlage.typ`. Der Trainingsplan für die Klientin oder den Klienten bietet ein Trainingsziel und eine durchgehend linierte Schreibfläche.

Das PDF kann direkt ausgedruckt werden. Für eine vorausgefüllte Kopie aus dem Verzeichnis `training` mit Typst kompilieren. Jeder Parameter ist optional. Barlow wird für den Dokumenttext verwendet, DejaVu Sans dient als Ersatzschrift.

```sh
typst compile --root . --input 'name=Vorname Nachname' \
  --input 'datum=18.12.2026' --input 'dauer=45 Minuten' \
  --input 'ziel=Technik beim Heben beobachten' \
  forms/session.typ "$HOME/GoogleDrive/Documents/Personal Training/Trainingsplan.pdf"
```

Für Schwimmeinheiten die JSON-Datei neben dem persönlichen PDF bearbeiten. Unter `serien` steht für jede Serie die Strecke je Wiederholung (`meter`), optional die Anzahl, die Aufgabe und bei Bedarf eine Liste von Detailzeilen. Beispiel: `{"anzahl": 4, "meter": 50, "aufgabe": "Kraul", "details": ["Locker schwimmen."]}`. Ein Eintrag mit `nur_begleitet: true` und einer Aufgabe erscheint kursiv. Die Gesamtstrecke summiert alle festgelegten Serien.

```sh
plan="$HOME/GoogleDrive/Documents/Personal Training/Klientinnen und Klienten/Vorname Nachname/Einheiten/Trainingsplan"
typst compile --root . --input "plan=$(cat "$plan.json")" forms/schwimmplan.typ "$plan.pdf"
```

Ältere JSON-Pläne lassen sich weiterhin mit `forms/session.typ` und dem Eingabeparameter `plan` erzeugen.

## Langhanteltraining

[Die Typst-Vorlage](forms/langhantel.typ) erzeugt drei einseitige Formulare. Ohne `name` bleibt eine Schreiblinie frei. Die Startwerte für 3 × 8 sind 10 kg beim Schulterdrücken und 15 kg beim Rudern. Die Überkopfkniebeuge mit Besenstiel ist mit 3 × 5 vorgesehen. Optional setzt `--input kniebeuge=17` eine Kniebeuge mit 17 kg ein. Mit der 10-kg-Stange und je zwei Scheiben à 1, 2,5 und 5 kg sind 10, 12, 15, 17, 20, 22, 25 oder 27 kg möglich.

Aus dem Verzeichnis `training` alle drei PDFs mit denselben persönlichen Angaben erzeugen. Das Protokoll enthält je Übung eine Zeile für zwölf Einheiten.

```sh
for typ in plan protokoll material; do
  typst compile --root . --input "typ=$typ" --input 'name=Vorname Nachname' \
    --input druecken=10 --input rudern=15 \
    forms/langhantel.typ "$HOME/GoogleDrive/Documents/Personal Training/Langhantel-$typ.pdf"
done
```

## Gesundheitserklärung

Die einseitige [Gesundheitserklärung zum Ausdrucken](forms/Gesundheitserklaerung.pdf) hat ein freies Feld für das Angebot. Zum Vorbefüllen den Parameter `angebot` beim Erzeugen der PDF aus dem Verzeichnis `training` setzen.

```sh
typst compile --root . --input 'angebot=Angeleitetes Krafttraining' \
  forms/gesundheitserklaerung.typ Gesundheitserklaerung-Krafttraining.pdf
```

## Klientenablage

Die persönlichen Unterlagen liegen unter `~/GoogleDrive/Documents/Personal Training/`. Die gemeinsame `Aussteller.json` enthält die Rechnungs- und Bankdaten. Unter `Klientinnen und Klienten/<Name>/` liegen die Unterordner `Stammdaten`, `Einheiten` und `Rechnungen`. Für die nächste Person dieselben drei Ordner anlegen.

## Rechnung erstellen

Der Generator erstellt eine deutsche Kleinbetragsrechnung für eine Trainingsleistung mit 19 % Umsatzsteuer bis einschließlich 250 € brutto. Er verwendet den gespeicherten Aussteller, berechnet Nettobetrag und Steuer auf Cent genau und erzeugt einen SEPA-Zahlungs-QR mit Betrag und Rechnungsnummer. Das PDF enthält die XML-Rechnungsdaten im ZUGFeRD-/Factur-X-Profil MINIMUM. Die Leistungsbeschreibung und die Überweisungsdaten stehen im sichtbaren Beleg. [§ 33 UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__33.html)

1. Eine neue JSON-Datei im privaten Rechnungsordner der betreffenden Person anlegen. Die nächste Nummer des privaten Trainings-Nummernkreises abfragen und als `number` eintragen. Das folgende Beispiel zeigt eine fiktive Nummer. Die Eingabedatei zusammen mit dem ausgestellten PDF aufbewahren.

   ```sh
   records="$HOME/GoogleDrive/Documents/Personal Training"
   private/.venv/bin/python billing/generate.py "$records/Aussteller.json" --next-number
   ```

   ```json
   {
     "number": "63174",
     "issued": "2027-01-08",
     "performed": "2027-01-08",
     "client": "Vorname Nachname",
     "service": "Beratung und Training (45 Minuten)",
     "gross": "50.00"
   }
   ```

2. Aus `training` mit Python und Typst erzeugen. Auf diesem Rechner ist die virtuelle Umgebung bereits eingerichtet.

   ```sh
   records="$HOME/GoogleDrive/Documents/Personal Training"
   bill="$records/Klientinnen und Klienten/Vorname Nachname/Rechnungen/63174.json"
   private/.venv/bin/python billing/generate.py "$records/Aussteller.json" "$bill"
   ```

   Das PDF erscheint neben der Eingabedatei. Ein vorhandenes PDF mit derselben Nummer wird vor Überschreiben geschützt. Mit `TYPST=/pfad/zu/typst` lässt sich die Typst-Binärdatei auswählen.

Für eine frische Installation aus `training`:

```sh
python3 -m venv private/.venv
private/.venv/bin/pip install -r billing/requirements.txt
```

Auf einem anderen Rechner die private `Aussteller.json` aus der eigenen Ablage übernehmen. Sie verwendet die Felder `name`, `street`, `postcode`, `city`, `email`, `vat_id`, `iban`, optional `bic` sowie `payment_days` als positive ganze Zahl (aktuell 14). Der private ganzzahlige `number_start` legt den Anfang der Trainingsreihe fest. Der Generator setzt die höchste numerische PDF-Rechnungsnummer in der gesamten privaten Ablage fort, auch über den Jahreswechsel. Ausgestellte Rechnungen in dieser Ablage aufbewahren.
