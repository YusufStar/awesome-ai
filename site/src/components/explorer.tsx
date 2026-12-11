"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { categoryMeta } from "@/lib/categories";
import type { Tool } from "@/lib/content";
import { ToolCard } from "./tool-card";

type Cat = { slug: string; title: string; count: number };

const PREVIEW = 3;

const FILTERS = [
  { id: "setup", label: "Has setup command", test: (t: Tool) => t.install.length > 0 },
  { id: "oss", label: "Open source", test: (t: Tool) => t.tags.includes("OSS") },
  {
    id: "free",
    label: "Free to start",
    test: (t: Tool) => t.tags.some((g) => g === "OSS" || g === "Free" || g === "Freemium"),
  },
  { id: "commercial", label: "Commercial use OK", test: (t: Tool) => !t.tags.includes("NC") },
] as const;

export function Explorer({ categories, tools }: { categories: Cat[]; tools: Tool[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>([]);
  const q = useDeferredValue(query.trim().toLowerCase());
  const input = useRef<HTMLInputElement>(null);

  // "/" focuses search, Escape clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        input.current?.focus();
      } else if (e.key === "Escape" && document.activeElement === input.current) {
        setQuery("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    if (!q && !active && !filters.length) return null;
    const words = q.split(/\s+/).filter(Boolean);
    const checks = FILTERS.filter((f) => filters.includes(f.id));
    return tools.filter((t) => {
      if (active && t.category !== active) return false;
      if (!checks.every((f) => f.test(t))) return false;
      const hay =
        `${t.name} ${t.description} ${t.subcategory} ${t.categoryTitle} ${t.tags.join(" ")} ${t.host}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [q, active, filters, tools]);

  const byCategory = useMemo(() => {
    const m = new Map<string, Tool[]>();
    for (const t of tools) m.set(t.category, [...(m.get(t.category) ?? []), t]);
    return m;
  }, [tools]);

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 bg-bg/85 px-4 pb-4 pt-2 backdrop-blur-xl">
        <label className="group relative block">
          <span className="sr-only">Search the list</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted transition group-focus-within:text-accent" />
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tools.length} entries — try "playwright", "local", "music", "skills"`}
            className="h-12 w-full rounded-xl border border-line bg-surface pl-11 pr-12 text-[15px] text-fg outline-none transition placeholder:text-muted focus:border-accent/60 focus:ring-4 focus:ring-accent/10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-fg/8 hover:text-fg"
            >
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-xs text-muted sm:block">
              /
            </kbd>
          )}
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const on = filters.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  startTransition(() => setFilters(on ? filters.filter((x) => x !== f.id) : [...filters, f.id]))
                }
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                  on
                    ? "border-accent/50 bg-accent/10 text-fg"
                    : "border-line text-muted hover:border-line-strong hover:text-fg"
                }`}
              >
                <span
                  className={`grid size-3.5 place-items-center rounded-sm border text-[9px] ${
                    on ? "border-accent bg-accent text-bg" : "border-line-strong"
                  }`}
                  aria-hidden="true"
                >
                  {on ? "✓" : ""}
                </span>
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          <Chip on={!active} onClick={() => startTransition(() => setActive(null))}>
            All
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c.slug}
              on={active === c.slug}
              hue={categoryMeta(c.slug).hue}
              onClick={() => startTransition(() => setActive(active === c.slug ? null : c.slug))}
            >
              {c.title}
              <span className="ml-1.5 tabular-nums opacity-60">{c.count}</span>
            </Chip>
          ))}
        </div>
      </div>

      {/* Picking a category or filter cross-fades the list; typing re-runs the stagger. */}
      <ViewTransition key={`${active}|${filters.join()}`} enter="list-in" exit="list-out" default="none">
      {results ? (
        <div className="mt-4">
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {results.length} {results.length === 1 ? "entry" : "entries"}
          </p>
          {results.length ? (
            <Grid key={q}>
              {results.map((t) => (
                <ToolCard key={t.id} tool={t} hue={categoryMeta(t.category).hue} />
              ))}
            </Grid>
          ) : (
            <p className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
              Nothing matches yet.{" "}
              <a className="text-accent underline-offset-4 hover:underline" href="#contribute">
                Suggest a tool
              </a>
              .
            </p>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-14">
          {categories.map((c) => {
            const list = byCategory.get(c.slug) ?? [];
            const { hue, icon: Icon } = categoryMeta(c.slug);
            return (
              <section key={c.slug} className="reveal" style={{ ["--hue" as string]: hue }}>
                <div className="mb-4 flex items-end justify-between gap-4">
                  <h3 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
                    <span className="hue-chip grid size-8 place-items-center rounded-lg">
                      <Icon className="size-4" />
                    </span>
                    {c.title}
                  </h3>
                  <Link
                    href={`/${c.slug}`}
                    className="group inline-flex shrink-0 items-center gap-1 text-sm text-muted transition hover:text-fg"
                  >
                    All {c.count}
                    <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                  </Link>
                </div>
                <Grid>
                  {list.slice(0, PREVIEW).map((t) => (
                    <ToolCard key={t.id} tool={t} hue={hue} />
                  ))}
                </Grid>
              </section>
            );
          })}
        </div>
      )}
      </ViewTransition>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

function Chip({
  on,
  hue = 255,
  onClick,
  children,
}: {
  on: boolean;
  hue?: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      style={{ ["--hue" as string]: hue }}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
        on ? "hue-on" : "border-line text-muted hover:border-line-strong hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}
