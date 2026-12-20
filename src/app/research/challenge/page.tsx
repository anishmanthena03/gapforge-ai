import { Header } from "@/components/header";
import { ChallengeForm } from "@/components/challenge-form";
import "./challenge.css";
export default function Page() {
  return (
    <>
      <Header />
      <main className="container workspace challenge">
        <p className="eyebrow">Workspace / Prior work</p>
        <div className="workspace-title">
          <div>
            <h1>Challenge My Idea</h1>
            <p>
              Find overlapping research and design a stronger test of your
              contribution.
            </p>
          </div>
        </div>
        <ChallengeForm />
      </main>
    </>
  );
}
