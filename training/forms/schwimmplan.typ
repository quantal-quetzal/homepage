#import "style.typ": *
#let plan = json(bytes(sys.inputs.at("plan")))
#set document(title: "Trainingsplan · " + plan.name, author: "Felix Gehring")
#show: sheet
#set text(size: 13pt)
#set par(leading: 0.6em)
#grid(columns: (1fr, auto), align: horizon, title[Trainingsplan], logo)
#v(2mm)
#text(size: 14pt)[#plan.name · #plan.datum · #plan.dauer]
#if plan.at("ziel", default: "") != "" [
  #v(3mm)
  #plan.ziel
]
#v(3mm)
#line(length: 100%, stroke: 0.65pt + rule)

#let total = 0
#for serie in plan.serien {
  let begleitet = serie.at("nur_begleitet", default: false)
  let distanz = if begleitet { "?" } else {
    let n = serie.at("anzahl", default: 1)
    total += n * serie.meter
    (if n > 1 { str(n) + " × " } else { "" }) + str(serie.meter) + " m"
  }
  block(above: 4.5mm, below: 0pt, breakable: false)[
    #grid(columns: (31mm, 1fr),
      text(weight: "semibold", fill: ink, distanz),
      [
        #text(weight: "semibold", style: if begleitet { "italic" } else { "normal" }, serie.aufgabe)
        #if begleitet {
          block(above: 1mm, below: 0pt, text(size: 11pt, style: "italic")[Nur beim begleiteten Training · Umfang offen])
        }
        #for detail in serie.at("details", default: ()) {
          block(above: 1mm, below: 0pt, detail)
        }
      ],
    )
  ]
}
#v(5mm)
#line(length: 100%, stroke: 0.65pt + rule)
#align(right)[#text(size: 13pt, weight: "semibold", fill: ink)[Gesamtstrecke · #total m]]
