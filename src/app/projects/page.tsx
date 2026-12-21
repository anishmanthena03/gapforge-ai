import { Header } from "@/components/header";
import { Projects } from "@/components/projects";
export default function Page() {
  return (
    <>
      <Header />
      <main className="container workspace">
        <p className="eyebrow">Workspace / Library</p>
        <div className="workspace-title">
          <div>
            <h1>Projects</h1>
            <p>
              Keep maps and research questions together. Folders are saved in
              this browser on this device.
            </p>
          </div>
        </div>
        <Projects />
      </main>
    </>
  );
}
