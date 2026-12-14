#import "style.typ": *
#set document(title: "Trainingsplan · Felix Personal Training", author: "Felix Gehring")
#show: sheet

// A private JSON plan can supply the fields and exercise rows in one input.
#let plan = json(bytes(sys.inputs.at("plan", default: "{}")))
#let value(key) = sys.inputs.at(key, default: plan.at(key, default: ""))
#let exercises = plan.at("uebungen", default: ())
#let caption(it) = text(size: 10.5pt, fill: ink, weight: "semibold", it)
#let field(name, content) = block(width: 100%)[
  #caption(name)
  #block(width: 100%, above: 1mm, below: 0pt, height: 9mm, inset: (top: 1mm),
    stroke: (bottom: 0.6pt + rule))[
    #text(size: 13pt)[#if content == "" { h(1pt) } else { content }]
  ]
]

#grid(columns: (1fr, auto), align: horizon,
  title[Trainingsplan], logo,
)
#v(6mm)
#grid(columns: (2fr, 1fr, 1fr), gutter: 7mm,
  field("Name", value("name")), field("Datum", value("datum")), field("Dauer", value("dauer")),
)
#v(3mm)
#field("Trainingsziel", value("ziel"))
#v(7mm)
#let lines = exercises.map(row => {
  if type(row) == str { return row }
  if row.at("nur_begleitet", default: false) {
    return emph(row.uebung + " (nur beim begleiteten Termin, Umfang offen; beim selbstständigen Training überspringen)")
  }
  // Keep the text of previously saved exercise rows in the free-form layout.
  ("uebung", "umfang", "hinweise").map(key => row.at(key, default: ""))
    .filter(part => part != "").join(" · ")
})
#table(
  columns: (1fr,),
  inset: (x: 0pt, y: 1.5mm),
  stroke: (bottom: 0.4pt + rule),
  ..range(calc.max(12, lines.len())).map(i => grid(
    columns: (0pt, 1fr), align: horizon,
    box(height: 11mm), lines.at(i, default: ""),
  )),
)
