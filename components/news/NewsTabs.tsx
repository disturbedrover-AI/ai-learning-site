"use client";

import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Newspaper, Radar } from "lucide-react";
import { slide } from "@/lib/motion";

type Tab = "radar" | "picks";

// The open tab lives in the address (#picks for Editor's picks; nothing or #radar for
// the Radar), so links and the back button work.
const readTab = (): Tab => (window.location.hash === "#picks" ? "picks" : "radar");
function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * "Radar" (automatic headlines, the default) and "Editor's picks" (curated posts).
 * Both panels are rendered on the server; this only switches which one shows.
 */
export function NewsTabs({
  radar,
  picks,
  radarCount,
}: {
  radar: React.ReactNode;
  picks: React.ReactNode;
  radarCount: number;
}) {
  const tab = useSyncExternalStore(subscribeToHash, readTab, () => "radar" as Tab);

  const choose = (next: Tab) => {
    history.replaceState(null, "", next === "picks" ? "#picks" : window.location.pathname);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  const tabs = [
    { id: "radar" as const, label: "Radar", icon: Radar, hint: `${radarCount} fresh headlines from AI sources` },
    { id: "picks" as const, label: "Editor's picks", icon: Newspaper, hint: "Curated, with why each one matters" },
  ];

  return (
    <div>
      <div role="tablist" aria-label="News views" className="flex flex-wrap gap-2 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => choose(t.id)}
            className={`relative -mb-px flex items-center gap-2 px-4 pt-2 pb-3 text-left transition-colors ${
              tab === t.id ? "text-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            <t.icon className="size-4" aria-hidden />
            <span>
              <span className="block font-display text-lg font-bold">{t.label}</span>
              <span className="hidden text-xs text-muted sm:block">{t.hint}</span>
            </span>
            {tab === t.id && (
              <motion.span layoutId="news-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" transition={slide} />
            )}
          </button>
        ))}
      </div>
      <div id="panel-radar" role="tabpanel" aria-labelledby="tab-radar" hidden={tab !== "radar"} className="pt-10">
        {radar}
      </div>
      <div id="panel-picks" role="tabpanel" aria-labelledby="tab-picks" hidden={tab !== "picks"} className="pt-10">
        {picks}
      </div>
    </div>
  );
}
