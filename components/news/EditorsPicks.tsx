"use client";

import { useState } from "react";
import { Lift } from "@/components/motion/Lift";
import { Reveal } from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { NewsBrowser } from "./NewsBrowser";
import { NewsCard, type NewsSummary } from "./NewsCard";

/**
 * Editor's picks: curated posts from the last 12 months (older ones behind
 * "Show older"), featured ones first, then the searchable list by month.
 */
export function EditorsPicks({ items, cutoff }: { items: NewsSummary[]; cutoff: string }) {
  const [showOlder, setShowOlder] = useState(false);
  const recent = items.filter((i) => i.date >= cutoff);
  const olderCount = items.length - recent.length;
  const shown = showOlder ? items : recent;
  const featured = shown.filter((i) => i.featured);

  if (items.length === 0) {
    return (
      <p className="rounded-3xl border border-dashed border-border px-6 py-12 text-center text-muted">
        No Editor&apos;s picks yet. The Radar has the latest headlines in the meantime.
      </p>
    );
  }

  return (
    <div>
      {featured.length > 0 && (
        <section aria-labelledby="featured-news" className="mb-16">
          <Reveal>
            <h2 id="featured-news" className="text-2xl font-bold text-foreground">
              Featured
            </h2>
          </Reveal>
          <Stagger className="mt-5 grid gap-5 md:grid-cols-2">
            {featured.map((item) => (
              <StaggerItem key={item.slug}>
                <Lift>
                  <NewsCard item={item} large />
                </Lift>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {shown.length > 0 ? (
        <NewsBrowser items={shown} />
      ) : (
        <p className="rounded-3xl border border-dashed border-border px-6 py-10 text-center text-muted">
          No picks in the last 12 months.
        </p>
      )}

      {olderCount > 0 && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setShowOlder((v) => !v)}
            className="text-sm font-semibold text-accent hover:underline"
          >
            {showOlder ? "Hide older picks" : `Show older (${olderCount} from more than a year ago)`}
          </button>
        </div>
      )}
    </div>
  );
}
