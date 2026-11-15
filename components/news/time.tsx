"use client";

import { useSyncExternalStore } from "react";

// "Now", refreshed every minute. Null while rendering on the server, so times
// like "5 min ago" are only worked out in the visitor's browser (and timezone).
let now: number | null = null;
function subscribeToClock(onChange: () => void) {
  const timer = setInterval(() => {
    now = Date.now();
    onChange();
  }, 60_000);
  return () => clearInterval(timer);
}

/** The current time in the browser (updates every minute), or null on the server. */
export const useNow = () => useSyncExternalStore(subscribeToClock, () => (now ??= Date.now()), () => null);

/** "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago". */
export function timeAgo(iso: string, current: number) {
  const minutes = Math.max(0, Math.round((current - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** "Today", "Yesterday", or "Monday 3 November", in the visitor's timezone. */
export function dayLabel(iso: string, current: number) {
  const day = new Date(iso);
  const today = new Date(current);
  const yesterday = new Date(current - 86_400_000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(day, today)) return "Today";
  if (same(day, yesterday)) return "Yesterday";
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(day);
}

/** A relative time ("3 h ago") that appears once the page is in the browser. */
export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  const current = useNow();
  return (
    <time dateTime={iso} className={className}>
      {current ? timeAgo(iso, current) : null}
    </time>
  );
}
