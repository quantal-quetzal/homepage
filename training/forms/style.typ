#let ink = rgb("#153b32")
#let sage = rgb("#e7efe8")
#let rule = rgb("#9caea3")
#let body = rgb("#202c27")
#let logo = grid(
  columns: (auto, auto, auto), column-gutter: 2mm, align: left + horizon,
  image("../brand/felix-ink.svg", width: 14.5mm, alt: "Felix"),
  line(angle: 90deg, length: 6.4mm, stroke: 0.5pt + rule),
  text(font: ("Barlow", "DejaVu Sans"), size: 8pt, fill: ink)[Personal \ Training],
)
#let label(it) = text(size: 9pt, weight: "semibold", fill: ink, it)
#let title(it) = text(size: 30pt, weight: "medium", fill: ink, it)
#let sheet(it) = {
  set page(paper: "a4", margin: (x: 19mm, top: 17mm, bottom: 17mm))
  set text(lang: "de", font: ("Barlow", "DejaVu Sans"), size: 11pt, fill: body)
  set par(leading: 0.6em)
  it
}
