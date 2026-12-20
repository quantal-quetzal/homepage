import { ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Signature } from "./Portrait";

export default function Header({ publication = false }) {
  return (
    <header className="masthead">
      <nav className="wrap">
        <Link className="brand" to="/">Felix Gehring<Signature /></Link>
        <Link className="back" to={publication ? "/personal-training/" : "/"}>
          <ArrowLeft aria-hidden="true" size={18} />
          {publication ? "Personal Training" : "Auswahl"}
        </Link>
      </nav>
    </header>
  );
}
