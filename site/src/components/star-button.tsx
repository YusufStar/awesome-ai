"use client";

import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { repoUrl, site } from "@/lib/site";
import { GitHubIcon } from "./github-icon";

const KEY = `stars:${site.repo}`;

// One request per page view, shared by every star button (GitHub allows 60/hour per IP).
let request: Promise<number | null> | null = null;

function loadStars(): Promise<number | null> {
  return (request ??= (async () => {
    const cached = sessionStorage.getItem(KEY);
    if (cached) return Number(cached);
    try {
      const r = await fetch(`https://api.github.com/repos/${site.repo}`);
      const d = r.ok ? await r.json() : null;
      if (typeof d?.stargazers_count !== "number") return null;
      sessionStorage.setItem(KEY, String(d.stargazers_count));
      return d.stargazers_count as number;
    } catch {
      return null;
    }
  })());
}

function useStars() {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    loadStars().then((n) => alive && setStars(n));
    return () => {
      alive = false;
    };
  }, []);
  return stars;
}

const fmt = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n);

export function StarButton({
  size = "md",
  label = "Star on GitHub",
}: {
  size?: "md" | "lg";
  label?: string;
}) {
  const stars = useStars();
  const lg = size === "lg";
  return (
    <a
      href={repoUrl}
      target="_blank"
      rel="noopener"
      className={`shimmer group inline-flex items-center gap-2 rounded-full bg-inverse font-medium text-inverse-fg transition hover:opacity-90 ${
        lg ? "h-12 px-6 text-[15px]" : "h-9 px-4 text-sm"
      }`}
    >
      <GitHubIcon className={lg ? "size-5" : "size-4"} />
      <span>{label}</span>
      <span className="inline-flex items-center gap-1 border-l border-inverse-fg/20 pl-2 tabular-nums">
        <Star
          className={`${lg ? "size-4" : "size-3.5"} fill-amber-400 text-amber-500 transition-transform duration-500 group-hover:rotate-[72deg] group-hover:scale-125`}
        />
        {stars !== null && <span>{fmt(stars)}</span>}
      </span>
    </a>
  );
}
