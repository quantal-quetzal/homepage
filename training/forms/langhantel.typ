#import "style.typ": *
#let typ = sys.inputs.at("typ", default: "plan")
#let titel = (plan: "Trainingsplan", material: "Material & Übergabe", protokoll: "Trainingsprotokoll").at(typ)
#let name = sys.inputs.at("name", default: "")
#let pro-seite = ("10": "Leere Stange", "12": "1 × 1 kg", "15": "1 × 2,5 kg", "17": "2,5 kg + 1 kg",
  "20": "1 × 5 kg", "22": "5 kg + 1 kg", "25": "5 kg + 2,5 kg", "27": "5 kg + 2,5 kg + 1 kg",
)
#let squat = sys.inputs.at("kniebeuge", default: "")
#let exercises = (
  (if squat == "" { "Überkopfkniebeuge" } else { "Kniebeuge" }, "3 × 5", squat),
  ("Schulterdrücken", "3 × 8", sys.inputs.at("druecken", default: "10")),
  ("Langhantelrudern", "3 × 8", sys.inputs.at("rudern", default: "15")),
)
#let start(uebung, kg) = {
  if kg != "" [#kg kg] else if uebung == "Überkopfkniebeuge" [Besenstiel] else [–]
}
#for (_, _, kg) in exercises {
  assert(kg == "" or kg in pro-seite, message: "Mögliche Startgewichte in kg sind 10, 12, 15, 17, 20, 22, 25 und 27.")
}
#set document(title: if name == "" { titel } else { titel + " · " + name })
#show: sheet
#set page(flipped: typ == "protokoll", margin: if typ == "protokoll" { 13mm } else { (x: 19mm, y: 17mm) })
#grid(columns: (1fr, auto), align: horizon, title(titel), logo)
#text(size: 15pt)[#if name == "" { box(width: 65mm, stroke: (bottom: 0.6pt + rule)) } else { name } · Langhanteltraining]
#v(4mm)
#if typ == "protokoll" [
  #let blank = ([],) * 12
  #table(
    columns: (46mm,) + (1fr,) * 12,
    rows: (11mm, 12mm) + (34mm,) * exercises.len(),
    align: (x, y) => horizon + (if x == 0 { left } else { center }),
    inset: (x: 1.5mm, y: 1mm),
    stroke: 0.65pt + rule,
    fill: (x, y) => if y == 0 { sage } else if x == 0 { rgb("#f3f7f4") },
    [*Einheit*], ..range(1, 13).map(i => text(size: 13pt, weight: "bold", fill: ink, str(i))),
    [*Datum*], ..blank,
    ..exercises.map(((uebung, umfang, kg)) => (
      [*#uebung* \ #label[#umfang · #start(uebung, kg)]], ..blank,
    )).flatten(),
  )
  #v(4mm)
  Besenstiel · abhaken #h(8mm) Langhantel · Gesamtgewicht in kg eintragen
] else [
  #set text(size: 12pt)
  #set par(leading: 0.5em)
  #set table(stroke: (bottom: 0.5pt + rule), inset: (x: 2mm, y: 3mm), fill: (_, y) => if y == 0 { sage })
  #let heading-line(it) = block(above: 6mm, below: 2mm, text(fill: ink, size: 16pt, weight: "semibold", it))
  #if typ == "material" [
    #set table(inset: (x: 2mm, y: 1.6mm))
    #heading-line[Packliste für die Ausleihe]
    #table(columns: (1fr, 30mm, 35mm, 30mm),
      [*Material*], [*Anzahl*], [*Gewicht*], [*Gepackt*],
      ..(("Langhantel", 1, 10), ("Scheibe 5 kg", 2, 10), ("Scheibe 2,5 kg", 2, 5), ("Scheibe 1 kg", 2, 2), ("Verschlüsse", 2, none), ("Besenstiel", 1, none)).map(row =>
        (row.at(0), str(row.at(1)), if row.at(2) == none { [–] } else { [#row.at(2) kg] }, square(size: 4mm, stroke: ink))).flatten())
    *Gesamtgewicht der Stange und der sechs Scheiben · 27 kg*

    #heading-line[Beladung mit der 10-kg-Stange]
    #table(columns: (45mm, 1fr),
      [*Gesamtgewicht*], [*Scheiben je Seite*],
      ..pro-seite.pairs().map(((kg, last)) => ([#kg kg], last)).flatten())

    #heading-line[Vor der Übergabe]
    - Stange, Scheiben und Verschlüsse auf passenden Sitz prüfen.
    - Übungen gemeinsam ausprobieren und das sichere Ablegen üben.
    #v(1fr)
    #line(length: 100%, stroke: rule)
    #label[Übergabedatum und Bemerkungen]
  ] else [
    #set text(size: 14pt)
    #heading-line[Aufwärmen]
    - Schultern locker vorwärts und rückwärts kreisen.
    - Besenstiel weit greifen, langsam anheben und wieder senken. Nur so weit gehen, wie es schmerzfrei möglich ist.

    #heading-line[Training]
    #set table(inset: (x: 2mm, y: 5mm))
    #table(columns: (1fr, 27mm, 34mm, 48mm),
      [*Übung*], [*Umfang*], [*Start*], [*Je Seite*],
      ..exercises.map(((uebung, umfang, kg)) => (
        uebung, umfang, start(uebung, kg),
        pro-seite.at(kg, default: [–]),
      )).flatten())
    #text(size: 12pt)[Gewichte inklusive 10-kg-Stange · 2–3 Minuten Pause zwischen den Sätzen]
  ]
]
