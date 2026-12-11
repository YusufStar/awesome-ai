import type { Metadata } from "next";
import { formatDate, getChangelog } from "@/lib/content";
import { repoUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Every tool added, removed or changed in the Awesome AI list, week by week.",
  alternates: { canonical: "/changelog" },
};

export default function ChangelogPage() {
  const entries = getChangelog();
  return (
    <div className="mx-auto max-w-3xl px-4 pt-16 sm:pt-24">
      <p className="rise font-mono text-xs uppercase tracking-widest text-accent">Changelog</p>
      <h1 className="rise mt-3 text-4xl font-semibold tracking-tight sm:text-5xl" style={{ ["--i" as string]: 1 }}>
        What changed, week by week.
      </h1>
      <p className="rise mt-4 text-muted" style={{ ["--i" as string]: 2 }}>
        New tools, removals and fixes.{" "}
        <a href={repoUrl} className="text-fg underline-offset-4 hover:underline">
          Watch the repo
        </a>{" "}
        to get them as they land.
      </p>
      <ol className="relative mt-14 space-y-12 border-l border-line pl-8">
        {entries.map((e) => (
          <li key={e.date} className="reveal relative">
            <span className="absolute -left-[37px] top-1.5 size-2.5 rounded-full bg-accent ring-4 ring-bg" />
            <h2>
              <time dateTime={e.date} className="font-mono text-sm text-muted">
                {formatDate(e.date)}
              </time>
            </h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-soft marker:text-muted">
              {e.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
