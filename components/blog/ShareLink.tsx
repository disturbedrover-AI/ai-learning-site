"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Link2, Share2 } from "lucide-react";
import { pop } from "@/lib/motion";
import { useHydrated } from "@/lib/useHydrated";

/** "Copy link" (and the device's own Share sheet where there is one) for a post. */
export function ShareLink({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  // Only known in the browser, so checked after hydration (the server can't tell).
  const hydrated = useHydrated();
  const canShare = hydrated && "share" in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  const button =
    "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-accent";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copy} className={button}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={copied ? "done" : "copy"}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={pop}
            className="inline-flex"
          >
            {copied ? <Check className="size-4 text-success" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
          </motion.span>
        </AnimatePresence>
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </button>
      {canShare && (
        <button
          type="button"
          onClick={() => navigator.share({ title, url }).catch(() => {})}
          className={button}
        >
          <Share2 className="size-4" aria-hidden /> Share
        </button>
      )}
    </div>
  );
}
