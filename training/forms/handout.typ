#import "@preview/cmarker:0.1.10"
#import "style.typ": *

#let (meta, body-text) = cmarker.render-with-metadata(
  sys.inputs.at("markdown"),
  metadata-block: "frontmatter-yaml",
  raw-typst: false,
  set-document-title: false,
)
#set document(title: "Trainingsplan · " + meta.name, author: "Felix Gehring")
#show: sheet
#set text(size: 13pt)
#set par(leading: 0.72em, spacing: 3mm)
#show heading.where(level: 2): it => block(
  width: 100%, above: 8mm, below: 3mm,
  stroke: (top: 0.5pt + rule), inset: (top: 2.5mm),
  text(size: 17pt, fill: ink, weight: "semibold", it.body),
)
#set enum(spacing: 2mm)
#grid(columns: (1fr, auto), align: horizon, title[Trainingsplan], logo)
#v(2mm)
#text(size: 13pt)[#meta.name #h(2mm) · #h(2mm) #meta.datum #h(2mm) · #h(2mm) #meta.dauer]
#v(4mm)
#block(width: 100%, fill: sage, inset: (x: 4mm, y: 3mm))[
  #label[Trainingsziel] \ #meta.ziel
]
#body-text
