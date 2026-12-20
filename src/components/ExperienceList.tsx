import experience from "../data/experience";
import ExperienceItem from "./ExperienceItem";

export default function ExperienceList() {
  return (
    <section className="wrap experience" aria-label="Professional experience">
      <h2>Professional experience</h2>
      <ul>
        {experience.map((item) => (
          <ExperienceItem key={item.period} {...item} />
        ))}
      </ul>
    </section>
  );
}
