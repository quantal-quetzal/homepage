#import "../forms/style.typ": *
#set document(title: "Felix · Personal Training · Druckmuster", author: "Felix Gehring")
#show: sheet
#let swatch(bg, asset) = block(width: 100%, height: 46mm, fill: bg, inset: 10mm)[
  #align(center + horizon, image(asset, width: 42mm))
]
#label[Felix Gehring / Personal Training]
#v(4mm)
#title[Wortmarke Felix]
#v(7mm)
#swatch(rgb("#eff3ec"), "felix-ink.svg")
#label[Waldgrün · \#153B32]
#v(5mm)
#swatch(ink, "felix-reverse.svg")
#label[Weiß auf dunklem Grund]
#v(5mm)
#swatch(rgb("#f6f5f0"), "felix-rainbow.svg")
#label[Spektrum auf hellem Grund]
#v(9mm)
#grid(columns: (1fr, auto), gutter: 7mm,
  [#label[Briefkopf in Originalgröße] \
  Die Wortmarke steht oben rechts. Eine feine Linie trennt sie von der Tätigkeitsbezeichnung.], logo)
