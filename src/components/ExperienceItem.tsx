import type { ReactNode } from "react";

interface ExperienceItemProps {
  period: string;
  company: ReactNode;
  description: ReactNode;
}

export default function ExperienceItem({
  period,
  company,
  description,
}: ExperienceItemProps) {
  return (
    <li className="grid gap-4 border-b border-black/30 py-6 last:border-b-0 lg:grid-cols-[11.25rem_18.75rem_minmax(0,1fr)] md:gap-5">
      <p className="font-mono text-base">{period}</p>
      <p className="font-bold">{company}</p>
      <p>{description}</p>
    </li>
  );
}
