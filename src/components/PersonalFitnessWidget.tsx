import { useEffect, useState } from "react";

const profileUrl =
  "https://www.personalfitness.de/suche/trainer/12032/felix-gehring-steinfurt.html";

export default function PersonalFitnessWidget() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const script = document.createElement("script");
    script.src = "https://www.personalfitness.de/widget.js";
    script.async = true;
    script.dataset.personalFitnessWidgetScript = "true";
    document.body.appendChild(script);

    return () => script.remove();
  }, [enabled]);

  return (
    <section className="bg-white" aria-labelledby="personalfitness-reviews">
      <div className="mx-auto grid max-w-[76rem] gap-10 px-5 py-16 sm:px-8 md:grid-cols-[14rem_minmax(0,1fr)] md:py-24">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#397967]">
            Geprüftes Profil
          </p>
          <h2
            id="personalfitness-reviews"
            className="mt-3 text-3xl font-bold leading-tight text-[#13251f]"
          >
            Bewertungen & Erfahrungen
          </h2>
          <a
            className="mt-4 inline-block text-[#153b32]"
            href={enabled ? profileUrl : `${profileUrl}#review-71531`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {enabled ? (
              <img
                src="https://www.personalfitness.de/embleme/12032.png"
                alt="Bewertungen zu Felix Gehring"
                width="120"
                height="137"
                loading="lazy"
              />
            ) : (
              <span>
                <span aria-label="5 von 5 Sternen" role="img">★★★★★</span>
                {" · Klara M."}
              </span>
            )}
          </a>
        </div>
        {enabled ? (
          <div data-pf-widget="12032" />
        ) : (
          <div id="datenschutz-bewertungen">
            <h3 className="font-bold">Datenschutz bei Bewertungen</h3>
            <p className="mt-2 max-w-2xl text-[#445c54]">
              Erst mit deinem Klick laden wir das Bewertungs-Widget und das
              Siegel von personalfitness.de (Personalfitness GbR, Ballindamm 3,
              20095 Hamburg). Dabei wird deine IP-Adresse an Server in
              Deutschland übertragen. Laut Anbieter speichert das Widget sie
              nicht, setzt keine Cookies und erstellt keine Nutzerprofile.{" "}
              <a
                href="https://www.personalfitness.de/datenschutz2.php"
                target="_blank"
                rel="noopener noreferrer"
              >
                Datenschutz bei PersonalFitness
              </a>
            </p>
            <button
              type="button"
              className="requires-js mt-5 cursor-pointer border border-[#153b32] bg-[#153b32] px-5 py-3 font-bold text-white transition hover:bg-transparent hover:text-[#153b32]"
              onClick={() => setEnabled(true)}
            >
              Bewertungen laden
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
