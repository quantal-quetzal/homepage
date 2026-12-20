import Portrait from "../components/Portrait";
import Header from "../components/Header";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import PersonalFitnessWidget from "../components/PersonalFitnessWidget";
import { publications } from "../data/publications";
import { getSeoMetadata, siteUrl } from "../seo";
import { useEffect, useState } from "react";
import useFavicon from "../hooks/useFavicon";

const profileUrl =
  "https://www.personalfitness.de/suche/trainer/12032/felix-gehring-steinfurt.html";
const contactUrl =
  "mailto:fit@felix-gehring.de?subject=Anfrage%20Personal%20Training";
const planContactUrl =
  "mailto:fit@felix-gehring.de?subject=Anfrage%20Trainingsplan";
const examContactUrl =
  "mailto:fit@felix-gehring.de?subject=Vorbereitung%20auf%20Pr%C3%BCfung%20oder%20Rettungsnachweis";
const barbellTrainingUrl =
  "https://www.trainerakademie-koeln.de/ausbildungen/langhanteltrainerinnenausbildung";

const { canonicalUrl, title } = getSeoMetadata("/personal-training");
const trainingSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": canonicalUrl,
  name: title,
  inLanguage: "de",
  isPartOf: { "@type": "WebSite", "@id": siteUrl + "/" },
  mainEntity: {
    "@type": "Service",
    "@id": canonicalUrl + "#training",
    name: "Personal Training in Ochtrup und Umgebung",
    serviceType: ["Schwimmtraining", "Kraft- und Athletiktraining", "Trainingsplanung für Triathlon"],
    areaServed: { "@type": "City", name: "Ochtrup" },
    provider: {
      "@type": "Person",
      "@id": siteUrl + "/#felix",
      name: "Felix Gehring",
      email: "fit@felix-gehring.de",
      image: siteUrl + "/imgs/felix-gehring-personal-trainer.webp",
      sameAs: profileUrl,
    },
  },
};

export default function TrainingPage() {
  useFavicon("/favicons/fit.svg");
  // Keep the static HTML evergreen between deployments.
  const [newYear, setNewYear] = useState(false);
  useEffect(() => {
    const month = new Date().getMonth();
    setNewYear(month === 11 || month === 0);
  }, []);

  return (
    <div className="training min-h-screen">
      <script type="application/ld+json">{JSON.stringify(trainingSchema)}</script>
      <Header />

      <main>
        <section className="intro">
          <div className="wrap">
            <div>
              <h1>
                <span className="kicker">Personal Training · Ochtrup & Umgebung</span>
                Dein Ziel gibt die Richtung vor.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#36564d] sm:text-xl">
                Schwimmtraining, Kraft und Athletik vom Einstieg bis zum
                Leistungssport. Ich erstelle dir auch einen{" "}
                <a className="text-[#2b6655] underline-offset-4" href="#trainingsplaene">
                  Trainingsplan
                </a>{" "}
                für deinen Triathlon.
              </p>
              <a
                className="mt-4 block w-fit font-bold text-[#2b6655] underline underline-offset-4"
                href="#qualifikation"
              >
                DOSB-Trainer B Leistungssport · Rettungssport
              </a>
              <a
                className="mt-8 action"
                href={contactUrl}
              >
                Training anfragen
                <ArrowUpRight aria-hidden="true" size={19} />
              </a>
            </div>
            <Portrait kind="training" />
          </div>
        </section>

        <section className="exam">
          <div className="wrap grid gap-12 py-16 md:py-20 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24">
            <div className="lg:sticky lg:top-8 lg:self-start">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#9bc7b5]">
                Gezielte Vorbereitung
              </p>
              <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight sm:text-4xl">
                Sportprüfungen und Rettungsnachweise
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-[#e7f2ef]">
                Schick mir die Anforderungen und deinen Prüfungstermin.
                Wir üben die Disziplinen, bei denen du noch unsicher bist.
              </p>
              <a
                className="mt-8 action"
                href={examContactUrl}
              >
                Prüfung besprechen
                <ArrowUpRight aria-hidden="true" size={19} />
              </a>
            </div>

            <div className="border-t border-[#53746a]">
              <article className="grid gap-2 border-b border-[#53746a] py-7 sm:grid-cols-[11rem_1fr] sm:gap-8">
                <h3 className="text-lg font-bold text-white">
                  Polizei & Hochschule
                </h3>
                <p className="text-lg leading-relaxed text-[#e7f2ef]">
                  Vorbereitung auf sportliche Aufnahmeprüfungen, abgestimmt auf
                  die geforderten Disziplinen und dein aktuelles
                  Leistungsniveau.
                </p>
              </article>
              <article className="grid gap-2 border-b border-[#53746a] py-7 sm:grid-cols-[11rem_1fr] sm:gap-8">
                <h3 className="text-lg font-bold text-white">
                  Berufsausbildung
                </h3>
                <p className="text-lg leading-relaxed text-[#e7f2ef]">
                  Gezieltes Training für anstehende Zwischen- oder
                  Abschlussprüfungen, damit Technik und Ausdauer auch unter
                  Prüfungsdruck sitzen.
                </p>
              </article>
              <article className="grid gap-2 border-b border-[#53746a] py-7 sm:grid-cols-[11rem_1fr] sm:gap-8">
                <h3 className="text-lg font-bold text-white">
                  Rettungsfähigkeit
                </h3>
                <p className="text-lg leading-relaxed text-[#e7f2ef]">
                  Praxisnahe Vorbereitung auf den Nachweis, den dein Arbeitgeber
                  oder deine Schulleitung von dir verlangt.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="trainingsplaene" className="plans">
          <div className="wrap py-16 md:py-24">
            <div className="grid gap-8 border-b border-black/30 pb-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24 lg:pb-16">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                  So arbeiten wir
                </p>
                <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight sm:text-4xl">
                  Individuelle Trainingspläne
                </h2>
                <a
                  className="mt-4 inline-flex items-center gap-2 font-bold text-[#153b32]"
                  href={planContactUrl}
                >
                  Trainingsplan anfragen
                  <ArrowUpRight aria-hidden="true" size={18} />
                </a>
              </div>
              <div className="max-w-2xl space-y-3 text-lg leading-relaxed text-[#445c54]">
                <p>
                  <strong>Triathlon</strong> · Ich stimme deine Schwimmeinheiten
                  auf die Wettkampfdistanz und deine Rad- und Lauftage ab.
                </p>
                <p>
                  <strong>{newYear ? "Start ins neue Jahr" : "Einstieg & Wiedereinstieg"}</strong>
                  {" · "}Du sagst mir, wann du Zeit hast. Ich plane kurze Schwimm-
                  und Krafteinheiten, die du selbstständig umsetzen kannst.
                </p>
              </div>
            </div>

            <div className="grid gap-8 py-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24 lg:py-16">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                Im Training
              </p>
              <div className="grid gap-10 sm:grid-cols-2 sm:gap-0">
                <article className="sm:pr-10">
                  <h3 className="text-2xl font-bold">Schwimmtraining</h3>
                  <p className="mt-4 text-lg leading-relaxed text-[#445c54]">
                    Wir arbeiten präzise an Technik, Wassergefühl und
                    Sicherheit. Du verstehst nicht nur, was du verändern sollst,
                    sondern auch warum.
                  </p>
                </article>
                <article className="border-t border-black/30 pt-10 sm:border-l sm:border-t-0 sm:pl-10 sm:pt-0">
                  <h3 className="text-2xl font-bold">Kraft & Athletik</h3>
                  <p className="mt-4 text-lg leading-relaxed text-[#445c54]">
                    Krafttraining, Langhantel und Kettlebell ergänzen das
                    Training dort, wo sie dich belastbarer machen und dein
                    sportliches Ziel unterstützen.
                  </p>
                </article>
              </div>
            </div>

            <div className="highlight grid gap-3 p-7 sm:grid-cols-[12rem_1fr] sm:gap-8">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                Erfahrung
              </p>
              <p className="max-w-3xl text-lg font-bold leading-relaxed">
                2025 begleitete ich als
                Trainer eine Mannschaft der Altersklasse 13/14 auf dem Weg zum
                deutschen Meistertitel.
              </p>
            </div>
          </div>
        </section>

        <section
          id="qualifikation"
          className="credentials"
        >
          <div className="wrap py-16 md:py-24">
            <div className="grid gap-8 border-b border-black/30 pb-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24 lg:pb-16">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                  Qualifikationen
                </p>
                <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight sm:text-4xl">
                  Fachlich fundiert. Praktisch vermittelt.
                </h2>
              </div>
              <p className="max-w-2xl self-end text-lg leading-relaxed text-[#445c54]">
                Meine Ausbildungen decken beide Seiten des Trainings ab: präzise
                Technikarbeit im Wasser und methodisch sauberes Krafttraining an Land.
                Dieses Wissen fließt direkt in deine Planung und jede gemeinsame Einheit.
              </p>
            </div>

            <div>
              <article className="grid gap-8 border-b border-black/30 py-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24 lg:py-14">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                    Im Wasser
                  </p>
                  <h3 className="mt-3 max-w-md text-2xl font-bold leading-tight sm:text-3xl">
                    DOSB-Trainer B Leistungssport
                  </h3>
                  <p className="mt-3 text-[#445c54]">
                    DLRG · Rettungssport
                  </p>
                  <p className="mt-2 text-sm text-[#445c54]">
                    Erteilt am <time dateTime="2026-11-17">17. November 2026</time>
                    {" · Gültig bis "}
                    <time dateTime="2029-12-31">31. Dezember 2029</time>
                  </p>
                </div>
                <div className="grid items-start gap-8 sm:grid-cols-[1fr_16.25rem] sm:gap-10">
                  <p className="text-lg leading-relaxed text-[#445c54]">
                    Mit der B-Lizenz Leistungssport im Rettungssport baue ich auf
                    meiner Trainer-C-Ausbildung auf. Der Schwerpunkt liegt auf
                    leistungsorientierter Trainingsplanung und der Entwicklung
                    von Athletinnen und Athleten. Dieses Wissen verbinde ich mit
                    präziser Technikarbeit im Schwimm- und Rettungssport.
                  </p>
                  <img
                    className="h-auto w-[16.25rem] max-w-full"
                    src="/imgs/DLRG-T-B-1524660-signet.jpg"
                    alt="DOSB-Trainer B Leistungssport Rettungssport der DLRG, Lizenz von Felix Gehring"
                    width="1417"
                    height="1045"
                    loading="lazy"
                  />
                </div>
              </article>

              <article className="grid gap-8 border-b border-black/30 py-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24 lg:py-14">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                    An Land
                  </p>
                  <h3 className="mt-3 max-w-md text-2xl font-bold leading-tight sm:text-3xl">
                    Langhanteltrainer
                  </h3>
                  <p className="mt-3 text-[#445c54]">
                    Trainerakademie Köln des DOSB
                  </p>
                </div>
                <div>
                  <p className="max-w-2xl text-lg leading-relaxed text-[#445c54]">
                    Die Ausbildung verbindet den technisch korrekten Einsatz der
                    Langhantel mit Didaktik und Trainingsmethodik. So kann ich
                    Langhanteltraining passend zur jeweiligen Sportart planen, vermitteln
                    und sicher in den Trainingsalltag integrieren.
                  </p>
                  <a
                    className="mt-6 inline-flex items-center gap-2 font-bold text-[#153b32]"
                    href={barbellTrainingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ausbildung bei der Trainerakademie
                    <ArrowUpRight aria-hidden="true" size={18} />
                  </a>
                </div>
              </article>
            </div>

            <div className="grid gap-8 border-b border-black/30 py-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#265c4f]">
                  Vertiefende Einblicke
                </p>
                <h3 className="mt-3 max-w-md text-2xl font-bold leading-tight">
                  Hausarbeiten aus der Trainerausbildung
                </h3>
              </div>
              <div>
                <p className="max-w-2xl text-lg leading-relaxed text-[#445c54]">
                  Für alle, die sich näher für Trainingssteuerung und die Arbeit mit
                  Nachwuchsathletinnen und -athleten interessieren.
                </p>
                <div className="mt-7 border-t border-black/30">
                  <Link
                    className="group flex items-start justify-between gap-6 border-b border-black/30 py-5 text-[#153b32] no-underline"
                    to={`${publications.dropout.path}/`}
                  >
                    <span>
                      <span className="block font-bold group-hover:underline">
                        Drop-out im Nachwuchsleistungssport
                      </span>
                      <span className="mt-1 block text-sm text-[#445c54]">
                        Trainer-B-Hausarbeit · 17. August 2026 · PDF
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-0.5 shrink-0"
                      size={18}
                    />
                  </Link>
                  <Link
                    className="group flex items-start justify-between gap-6 border-b border-black/30 py-5 text-[#153b32] no-underline"
                    to={`${publications.performance.path}/`}
                  >
                    <span>
                      <span className="block font-bold group-hover:underline">
                        Leistungskontrolle im Rettungssport
                      </span>
                      <span className="mt-1 block text-sm text-[#445c54]">
                        Trainer-C-Hausarbeit · mit Sabrina Ternes · 14. November 2017 · PDF
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-0.5 shrink-0"
                      size={18}
                    />
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid gap-8 pt-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-24">
              <div className="flex items-center gap-3 text-[#265c4f]">
                <MapPin aria-hidden="true" size={22} />
                <h2 className="text-sm font-bold uppercase tracking-[0.12em]">
                  Training & Kontakt
                </h2>
              </div>
              <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-start">
                <p className="max-w-xl text-lg leading-relaxed text-[#445c54]">
                  In Ochtrup und Umgebung: outdoor, bei dir zu Hause oder im
                  Fitnessstudio. Online-Training nach Absprache, auf Deutsch oder Englisch.
                </p>
                <div className="sm:text-right">
                  <a className="block font-bold text-[#153b32]" href={contactUrl}>
                    fit@felix-gehring.de
                  </a>
                  <a
                    className="mt-3 inline-flex items-center gap-2 font-bold text-[#153b32]"
                    href={profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Profil auf PersonalFitness.de
                    <ArrowUpRight aria-hidden="true" size={18} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <PersonalFitnessWidget />
      </main>
    </div>
  );
}
