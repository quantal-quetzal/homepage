export type ProfileKind = "software" | "training";

export function Signature() {
  return (
    <svg className="signature" aria-hidden="true" viewBox="0 0 170 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 13 16 4 28 20 40 4 52 20 64 4 76 17 Q84 24 93 12 T111 12 T129 12 T147 12 T166 11" />
    </svg>
  );
}

export default function Portrait({ kind }: { kind: ProfileKind }) {
  const dev = kind === "software";
  return (
    <div className={`portrait ${kind}`}>
      <svg aria-hidden="true" viewBox="0 0 420 228" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
        {dev ? (
          <>
            <path transform="rotate(-12 56 93)" d="m36 80-17 13 17 13m17 8 13-43m17 9 16 13-16 13" />
            <path d="M336 171h17v-17h18v-17h17" />
            <path fill="var(--paper)" d="m350 56 5 13 14 4-14 5-5 14-5-14-14-5 14-4z" />
            <path d="M378 41v15m-7-8h14M75 162v20m-10-10h20" />
          </>
        ) : (
          <>
            {[0, 14, 28].map(y => (
              <path key={y} transform={`translate(0 ${y})`} d="M324 127q10-13 20 0t20 0 20 0 20 0" />
            ))}
            <path d="m57 55 15 18M31 85l28 6M90 41l1 20" />
            <circle cx="65" cy="158" r="10" fill="var(--paper)" />
            <circle cx="42" cy="185" r="6" fill="var(--paper)" />
            <circle cx="357" cy="63" r="7" />
          </>
        )}
      </svg>
      <div className="photo" data-portrait={kind}>
        <img
          src={dev ? "/imgs/felix-gehring-software.webp" : "/imgs/felix-gehring-personal-trainer.webp"}
          alt={dev ? "Felix Gehring" : "Felix Gehring, Personal Trainer in Ochtrup und Umgebung"}
          fetchPriority="high"
        />
      </div>
    </div>
  );
}
