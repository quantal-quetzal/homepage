import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import Portrait, { Signature } from "../components/Portrait";

const choices = [
  {
    to: "/software/",
    title: "Softwareentwickler",
    description: "IT-Beratung und Entwicklung mit TypeScript, React, Java, AWS und KI.",
    action: "Zum Entwicklerprofil",
    side: "software",
  },
  {
    to: "/personal-training/",
    title: "Personal Trainer",
    description: "Schwimmtraining, Kraft und Athletik. Vom Einstieg bis zum Leistungssport.",
    action: "Zum Trainerprofil",
    side: "training",
  },
] as const;

export default function WelcomePage() {
  return (
    <main className="welcome" aria-label="Profil auswählen">
      <h1>Felix Gehring<Signature /></h1>
      <div className="choices">
        {choices.map(choice => (
          <Link className={`choice ${choice.side}`} key={choice.to} to={choice.to}>
            <Portrait kind={choice.side} />
            <h2>{choice.title}</h2>
            <p>{choice.description}</p>
            <span className="action">
              {choice.action}
              <ArrowRight aria-hidden="true" size={21} />
            </span>
          </Link>
        ))}
      </div>
      <p className="location"><MapPin aria-hidden="true" size={18} /> Ochtrup, Deutschland</p>
    </main>
  );
}
