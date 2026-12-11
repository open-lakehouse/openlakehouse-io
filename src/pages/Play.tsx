import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { DockFishing } from "@/components/play/DockFishing";

const Play = () => (
  <div className="flex min-h-screen flex-col bg-background text-foreground">
    <Seo
      title="Dock fishing"
      description="A small, cozy fishing game on the Open Lakehouse dock. Cast, reel, and catch securables and clean records."
      path="/play"
      noindex
    />
    <header className="border-b border-border">
      <div className="container flex flex-wrap items-center justify-between gap-3 py-4">
        <Link to="/" className="text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span aria-hidden="true">← </span>Back to the site
        </Link>
        <h1 className="text-base font-semibold">Dock fishing</h1>
      </div>
    </header>
    <main className="container flex-1 py-6">
      <DockFishing />
    </main>
  </div>
);

export default Play;
