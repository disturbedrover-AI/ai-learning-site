import { cacheLife } from "next/cache";

const DAY = 86_400_000;
const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * Date limits for news, as "YYYY-MM-DD", worked out on the server at most once a day:
 * - `picks`: Editor's picks older than this (12 months) hide behind "Show older";
 * - `recent`: an Editor's pick newer than this (30 days) is highlighted on Home.
 */
export async function getNewsCutoffs() {
  "use cache";
  cacheLife("days");
  const now = Date.now();
  return { picks: isoDate(now - 365 * DAY), recent: isoDate(now - 30 * DAY) };
}
