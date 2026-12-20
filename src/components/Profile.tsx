import { ArrowUpRight } from "lucide-react";
import Portrait from "./Portrait";

export default function Profile() {
  return (
    <section className="intro" aria-labelledby="profile-title">
      <div className="wrap">
        <div>
          <p className="kicker">Software development · Ochtrup, Germany</p>
          <h1 id="profile-title">Hi, I'm Felix</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed sm:text-xl">
            I am a full-stack developer specializing in TypeScript,
            React, Java, AWS, and AI integration. I enjoy combining modern technologies with
            a pragmatic approach to legacy systems and communicating across technical and
            non-technical teams.
          </p>
          <a className="action mt-8" href="mailto:dev@felix-gehring.de">
            dev@felix-gehring.de <ArrowUpRight aria-hidden="true" size={19} />
          </a>
        </div>
        <Portrait kind="software" />
      </div>
    </section>
  );
}
