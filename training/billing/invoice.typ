#import "../forms/style.typ": *
#let d = json("data.json")
#let seller = d.seller
#let bill = d.invoice
#let euro(amount) = amount.replace(".", ",") + " €"
#set document(title: "Rechnung " + bill.number, author: seller.name)
#show: sheet
#align(right, logo)
#v(13mm)
#title[Rechnung]
#v(4mm)
#grid(columns: (1fr, auto), column-gutter: 8mm,
  [
    #label[Rechnung an] \
    #text(size: 16pt)[#bill.client]
  ], [
    #label[Rechnungsnummer] \ #bill.number \
    #v(2mm)
    #label[Rechnungsdatum] \ #d.issued
  ],
)
#v(12mm)
#table(
  columns: (auto, 1fr, auto, auto),
  inset: (x: 2mm, y: 3mm),
  align: (left, left, center, right),
  stroke: (x: none, y: 0.6pt + rule),
  fill: (x, y) => if y == 0 { sage },
  table.header(label[Pos.], label[Leistung], label[Menge], label[Netto]),
  [1], [#bill.service \ #text(size: 9pt)[Leistungsdatum #d.performed]],
  [1], [#euro(d.net)],
)
#v(4mm)
#align(right)[
  #grid(columns: (auto, auto), column-gutter: 10mm, row-gutter: 2mm, align: (left, right),
    [Nettobetrag], [#euro(d.net)],
    [Umsatzsteuer (19 %)], [#euro(d.tax)],
    text(size: 16pt, fill: ink)[Gesamtbetrag], text(size: 16pt, fill: ink)[#euro(d.gross)],
  )
]
#v(11mm)
#grid(columns: (1fr, 36mm), column-gutter: 5mm, align: horizon,
  [
    #label[Überweisung] \
    Zahlbar innerhalb von #seller.payment_days Tagen ab Rechnungsdatum. \
    #v(2mm)
    #seller.name \
    IBAN #d.grouped_iban \
    #if seller.bic != "" [BIC #seller.bic \ ]
    Verwendungszweck #bill.number
  ], align(center)[
    #image("payment.svg", width: 32mm, alt: "SEPA-Überweisung per QR-Code") \
    #text(size: 8pt)[Mit Banking-App scannen]
  ],
)
#v(1fr)
#line(length: 100%, stroke: 0.6pt + rule)
#grid(columns: (1fr, auto), gutter: 6mm,
  [#seller.name \ #seller.street · #seller.postcode #seller.city],
  align(right)[#seller.email \ USt-IdNr. #seller.vat_id],
)
