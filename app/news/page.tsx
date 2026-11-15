import type { Metadata } from "next";
import { Suspense } from "react";
import { Radar as RadarIcon, Rss } from "lucide-react";
import { EditorsPicks } from "@/components/news/EditorsPicks";
import type { NewsSummary } from "@/components/news/NewsCard";
import { NewsTabs } from "@/components/news/NewsTabs";
import { RadarList } from "@/components/news/RadarList";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { withoutBody } from "@/lib/content";
import { canDraftPosts } from "@/lib/auth/permissions";
import { getNewsCutoffs } from "@/lib/news-dates";
import { getRadar, type Radar } from "@/lib/radar";
import { getCheckedNews } from "@/lib/related";

export const metadata: Metadata = {
  title: "News",
  alternates: {
    types: {
      "application/rss+xml": [
        { url: "/news/radar.xml", title: "AI Learning: Radar" },
        { url: "/news/rss.xml", title: "AI Learning: Editor's picks" },
      ],
    },
  },
};

export default async function NewsPage() {
  // Only what the cards need, so the full text isn't sent to the browser.
  const picks: NewsSummary[] = getCheckedNews().map(withoutBody);
  // Both cached: the Radar refreshes at most hourly, the date limits daily.
  const [radar, cutoffs] = await Promise.all([getRadar(), getNewsCutoffs()]);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
      <PageHeader
        eyebrow="News"
        title="What's new in AI"
        description="Fresh headlines from the AI labs, researchers and community, plus hand-picked stories explained for beginners."
      />
      <Reveal className="-mt-6 mb-12 flex flex-wrap gap-2">
        <ButtonLink href="/news/radar.xml" variant="secondary" className="px-4 py-2">
          <RadarIcon className="size-4" aria-hidden /> Radar feed
        </ButtonLink>
        <ButtonLink href="/news/rss.xml" variant="secondary" className="px-4 py-2">
          <Rss className="size-4" aria-hidden /> Editor&apos;s picks feed
        </ButtonLink>
      </Reveal>

      <NewsTabs
        radarCount={radar.items.length}
        radar={
          // Inside Suspense because "Make this a post" depends on who's signed in.
          <Suspense>
            <RadarPanel radar={radar} />
          </Suspense>
        }
        picks={<EditorsPicks items={picks} cutoff={cutoffs.picks} />}
      />
    </div>
  );
}

async function RadarPanel({ radar }: { radar: Radar }) {
  return <RadarList radar={radar} canDraft={await canDraftPosts()} />;
}
