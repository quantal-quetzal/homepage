#import "style.typ": *

#let angebot = sys.inputs.at("angebot", default: "")
#set document(title: "Selbsterklärung zum Gesundheitszustand", author: "Felix Gehring")
#show: sheet
#set par(leading: 0.48em)

#let linie = 0.6pt + rule
#let schreibfeld(titel, inhalt: none) = block(width: 100%)[
  #label(titel)
  #block(width: 100%, height: 8mm, above: 1mm, below: 0pt,
    stroke: (bottom: linie), inhalt)
]
#let abschnitt(titel) = text(size: 15pt, weight: "semibold", fill: ink, titel)
#let option(inhalt) = grid(columns: (4mm, 1fr), column-gutter: 3mm,
  square(size: 3.8mm, stroke: 0.75pt + ink), inhalt)

#grid(columns: (1fr, auto), align: horizon,
  text(size: 24pt, weight: "medium", fill: ink)[Selbsterklärung zum\ Gesundheitszustand], logo)
#v(4mm)
#schreibfeld([Angebot / Tätigkeit], inhalt: angebot)
#v(2mm)
#grid(columns: (2fr, 1fr), column-gutter: 8mm,
  schreibfeld[Vor- und Nachname der teilnehmenden Person], schreibfeld[Geburtsdatum])

#v(5mm)
#abschnitt[Gesundheitliche Selbsteinschätzung]

Gehen Sie die Liste für sich oder die von Ihnen vertretene Person durch. Welche Punkte treffen heute zu oder trafen früher zu?

#block(width: 100%, fill: sage, inset: 3mm, radius: 1mm)[
  #set text(size: 10.5pt)
  #set list(indent: 0pt, body-indent: 3.4mm, spacing: 1.5mm)
  #grid(columns: (1fr, 1fr), column-gutter: 6mm,
    [
      - Herz-Kreislauf-Erkrankungen, Bluthochdruck oder geringe körperliche Belastbarkeit
      - Asthma, Atemnot bei Belastung, andere Lungenleiden oder starke Allergien
      - Ohr- oder Nebenhöhlenbeschwerden, Hörminderung oder Gleichgewichtsstörungen
      - Krampfanfälle, Ohnmacht, Gedächtnisstörungen oder wiederkehrende Migräne
    ],
    [
      - Diabetes oder Störungen der Blutgerinnung
      - Rücken- oder Gelenkbeschwerden, Verletzungen oder Folgen einer Operation
      - Bauchwandbrüche, Geschwüre oder andere Magen-Darm-Erkrankungen
      - Angstzustände oder andere psychische Beschwerden, die die Teilnahme erschweren
    ])
]
Denken Sie auch an weitere Erkrankungen und an Medikamente, Alkohol oder andere Substanzen, die die Teilnahme beeinträchtigen könnten. Trifft ein Punkt zu oder sind Sie unsicher, besprechen Sie vorab mit Ihrer Ärztin oder Ihrem Arzt, welche Belastung möglich ist.

#v(3mm)
#abschnitt[Erklärung zur Teilnahme]

Bitte kreuzen Sie nach ärztlicher Rücksprache die passende Aussage an.

#option[Mir sind keine gesundheitlichen Einschränkungen für die Teilnahme bekannt.]
#v(1mm)
#option[Die Teilnahme ist mit Einschränkungen möglich. Bitte beschreiben Sie, was die Trainingsleitung beachten soll, etwa welche Belastungen zu vermeiden sind.]
#for i in range(3) { block(width: 100%, height: 8mm, above: 0pt, below: 0pt, stroke: (bottom: linie)) }

#v(2mm)
Mir ist bewusst, dass gesundheitliche Beschwerden das Risiko bei der Teilnahme erhöhen können. Ändert sich der Gesundheitszustand, kläre ich ärztlich, ob eine Anpassung oder Pause nötig ist. Neue Einschränkungen teile ich der Trainingsleitung unverzüglich mit.

#text(size: 10pt)[Die Trainingsleitung behandelt die Angaben vertraulich und verwendet sie ausschließlich zur Vorbereitung und Durchführung des genannten Angebots. Die Erklärung gilt höchstens zwei Jahre.]

#v(1fr)
#grid(columns: (0.8fr, 1fr, 1.2fr), column-gutter: 5mm,
  ..([Ort, Datum], [Unterschrift der\ teilnehmenden Person], [Ggf. Unterschrift der\ vertretungsberechtigten Person]).map(it =>
    block(width: 100%, stroke: (top: linie), inset: (top: 1.5mm), label(it))))
