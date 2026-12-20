import ExperienceList from "../components/ExperienceList";
import Header from "../components/Header";
import Profile from "../components/Profile";

export default function SoftwarePage() {
  return (
    <div className="software">
      <Header />
      <main>
        <Profile />
        <ExperienceList />
      </main>
    </div>
  );
}
