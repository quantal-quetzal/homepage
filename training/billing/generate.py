"""Generate one domestic German small-amount training invoice, offline."""
import argparse
import fcntl
import json
import os
import re
import shutil
import subprocess
import tempfile
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

import segno
from facturx import generate_from_binary, get_xml_namespaces
from lxml import etree
from lxml.builder import ElementMaker
from stdnum import iban
from stdnum.de import vat

ROOT = Path(__file__).resolve().parents[1]
CENT = Decimal("0.01")


def read_fields(path, fields):
    data = json.loads(path.read_text(encoding="utf-8"))
    for field in fields.split():
        value = data.get(field)
        if not isinstance(value, str) or not value.strip() or not value.isprintable():
            raise ValueError(f"{path.name}: ungültiges Feld {field}")
        data[field] = value.strip()
    return data


def next_number(seller_path):
    profile = json.loads(seller_path.read_text(encoding="utf-8"))
    start = profile.get("number_start")
    if type(start) is not int or start < 1:
        raise ValueError("In der Ausstellerdatei einen positiven ganzzahligen number_start setzen")
    numbers = (int(p.stem) for p in seller_path.parent.rglob("*.pdf")
               if re.fullmatch(r"[0-9]{1,35}", p.stem))
    return max(start, max(numbers, default=0) + 1)


def invoice_xml(seller, bill, net, tax, gross):
    ns = get_xml_namespaces("factur-x")
    rsm = ElementMaker(namespace=ns["rsm"], nsmap=ns)
    ram = ElementMaker(namespace=ns["ram"])
    udt = ElementMaker(namespace=ns["udt"])
    context = rsm.ExchangedDocumentContext(ram.GuidelineSpecifiedDocumentContextParameter(
        ram.ID("urn:factur-x.eu:1p0:minimum")
    ))
    document = rsm.ExchangedDocument(
        ram.ID(bill["number"]), ram.TypeCode("380"),
        ram.IssueDateTime(udt.DateTimeString(bill["issued"].replace("-", ""), format="102")),
    )
    parties = ram.ApplicableHeaderTradeAgreement(
        ram.SellerTradeParty(
            ram.Name(seller["name"]), ram.PostalTradeAddress(ram.CountryID("DE")),
            ram.SpecifiedTaxRegistration(ram.ID(seller["vat_id"], schemeID="VA")),
        ),
        ram.BuyerTradeParty(ram.Name(bill["client"])),
    )
    settlement = ram.ApplicableHeaderTradeSettlement(
        ram.InvoiceCurrencyCode("EUR"),
        ram.SpecifiedTradeSettlementHeaderMonetarySummation(
            ram.TaxBasisTotalAmount(net), ram.TaxTotalAmount(tax, currencyID="EUR"),
            ram.GrandTotalAmount(gross), ram.DuePayableAmount(gross),
        ),
    )
    transaction = rsm.SupplyChainTradeTransaction(
        parties, ram.ApplicableHeaderTradeDelivery(), settlement
    )
    return etree.tostring(rsm.CrossIndustryInvoice(context, document, transaction),
                          encoding="UTF-8", xml_declaration=True)


def generate(seller_path, invoice_path):
    seller = read_fields(seller_path, "name street postcode city email vat_id iban")
    bill = read_fields(invoice_path, "number issued performed client service gross")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,34}", bill["number"]):
        raise ValueError("Rechnungsnummer: 1–35 Buchstaben, Ziffern, Bindestriche oder Unterstriche")
    output = invoice_path.parent / f'{bill["number"]}.pdf'
    if output.exists():
        raise FileExistsError(f"Rechnung bereits vorhanden: {output}")
    issued = date.fromisoformat(bill["issued"])
    performed = date.fromisoformat(bill["performed"])
    bill["issued"] = issued.isoformat()
    if not re.fullmatch(r"[0-9]{1,3}([.,][0-9]{1,2})?", bill["gross"]):
        raise ValueError("Bruttobetrag in Euro mit höchstens zwei Nachkommastellen angeben")
    gross = Decimal(bill["gross"].replace(",", ".")).quantize(CENT)
    if not 0 < gross <= 250:
        raise ValueError("Diese Vorlage ist für Kleinbetragsrechnungen bis 250 € ausgelegt")
    net = (gross / Decimal("1.19")).quantize(CENT, rounding=ROUND_HALF_UP)
    net, tax, gross = str(net), str(gross - net), str(gross)
    account = iban.validate(seller["iban"])
    if not seller["vat_id"].startswith("DE") or not vat.is_valid(seller["vat_id"]):
        raise ValueError("Deutsche USt-IdNr. prüfen")
    bic = seller.get("bic", "")
    if bic and not re.fullmatch("[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?", bic):
        raise ValueError("BIC prüfen")
    seller["bic"] = bic
    if len(seller["name"]) > 70 or type(seller.get("payment_days")) is not int or seller["payment_days"] <= 0:
        raise ValueError("Kontoinhaber oder Zahlungsfrist prüfen")
    # EPC069-12 version 002, UTF-8, unstructured remittance information.
    payload = "\n".join(["BCD", "002", "1", "SCT", bic, seller["name"], account,
                         "EUR" + gross, "", "", bill["number"]])
    xml = invoice_xml(seller, bill, net, tax, gross)
    data = dict(seller=seller, invoice=bill, net=net, tax=tax, gross=gross,
                issued=issued.strftime("%d.%m.%Y"), performed=performed.strftime("%d.%m.%Y"),
                grouped_iban=iban.format(account))
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        work = Path(tmp)
        # Keep records outside the website root. Only copy the necessary layout assets.
        for folder in ("forms", "brand", "billing"):
            (work / folder).mkdir()
        for asset in ("forms/style.typ", "brand/felix-ink.svg", "billing/invoice.typ"):
            shutil.copyfile(ROOT / asset, work / asset)
        layout = work / "billing"
        (layout / "data.json").write_text(json.dumps(data), encoding="utf-8")
        qr = segno.make_qr(payload, error="m", encoding="utf-8", boost_error=False)
        qr.save(layout / "payment.svg", scale=4, border=4, dark="#000", light="#fff")
        subprocess.run([os.environ.get("TYPST", "typst"), "compile", "--pdf-standard", "a-3b",
                        "--root", work, layout / "invoice.typ", work / "page.pdf"], check=True)
        pdf = generate_from_binary((work / "page.pdf").read_bytes(), xml, level="minimum",
                                   check_xsd=True, lang="de-DE", afrelationship="data")
        ready = work / "invoice.pdf"
        ready.write_bytes(pdf)
        ready.chmod(0o600)
        # Same-filesystem, atomic publication that refuses an existing invoice.
        if "number_start" in seller:
            if not output.resolve().is_relative_to(seller_path.resolve().parent):
                raise ValueError("Diese Nummernreihe verwendet die gemeinsame private Ablage")
            with seller_path.open("rb") as profile:
                fcntl.flock(profile, fcntl.LOCK_EX)
                expected = str(next_number(seller_path))
                if bill["number"] != expected:
                    raise ValueError(f"Nächste freie Rechnungsnummer: {expected}")
                os.link(ready, output)
        else:
            os.link(ready, output)
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("seller", type=Path, help="Private JSON-Datei mit den Ausstellerdaten")
    parser.add_argument("invoice", type=Path, nargs="?", help="Private JSON-Datei für diese Rechnung")
    parser.add_argument("--next-number", action="store_true", help="Nächste Nummer der gemeinsamen Ablage anzeigen")
    args = parser.parse_args()
    if args.next_number == (args.invoice is not None):
        parser.error("Entweder die Rechnungsdatei oder --next-number angeben")
    try:
        print(next_number(args.seller) if args.next_number else generate(args.seller, args.invoice))
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as err:
        parser.exit(1, f"{err}\n")
