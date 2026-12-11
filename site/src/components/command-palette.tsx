"use client";

import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { categoryMeta } from "@/lib/categories";

type Cat = { slug: string; title: string; count: number };
type Item = { n: string; d: string; p: string; c: string; s: string; t: string[] };
type Row = { key: string; href: string; title: string; sub: string; hue: number; badge?: string };

const LIMIT = 40;

// Search over the whole list from any page. Opens with Ctrl+K / Cmd+K or the header button.
// The index (/search.json) is fetched the first time the palette opens.
export function CommandPalette({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const loading = useRef(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const open = useCallback(() => {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    if (loading.current) return;
    loading.current = true;
    fetch("/search.json")
      .then((r) => r.json())
      .then(setItems)
      .catch(() => {
        loading.current = false;
      });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const rows = useMemo<Row[]>(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const match = (hay: string) => words.every((w) => hay.includes(w));
    const cats = categories
      .filter((c) => match(c.title.toLowerCase()))
      .map((c) => ({
        key: c.slug,
        href: `/${c.slug}`,
        title: c.title,
        sub: `Category · ${c.count} entries`,
        hue: categoryMeta(c.slug).hue,
      }));
    if (!words.length) return cats;
    const tools = (items ?? [])
      .filter((t) => match(`${t.n} ${t.d} ${t.s} ${t.t.join(" ")}`.toLowerCase()))
      // Name matches first.
      .sort((a, b) => Number(match(b.n.toLowerCase())) - Number(match(a.n.toLowerCase())))
      .slice(0, LIMIT)
      .map((t) => ({
        key: t.p,
        href: t.p,
        title: t.n,
        sub: t.d,
        hue: categoryMeta(t.c).hue,
        badge: t.s,
      }));
    return [...cats.slice(0, 3), ...tools];
  }, [query, items, categories]);

  const go = (href: string) => {
    dialog.current?.close();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % Math.max(rows.length, 1);
      setActive(next);
      list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && rows[active]) {
      e.preventDefault();
      go(rows[active].href);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="flex h-9 items-center gap-2 rounded-full border border-line px-3 text-sm text-muted transition hover:border-line-strong hover:text-fg"
      >
        <Search className="size-4" />
        <span className="hidden md:inline">Search</span>
        <kbd className="hidden rounded border border-line px-1.5 font-mono text-[11px] md:inline">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        onClose={() => {
          setQuery("");
          setActive(0);
        }}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="mx-auto mb-auto mt-[12vh] w-[min(640px,92vw)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-fg shadow-2xl"
      >
        <label className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 shrink-0 text-muted" />
          <span className="sr-only">Search the list</span>
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search tools, MCP servers, skills…"
            className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-line px-1.5 font-mono text-[11px] text-muted">Esc</kbd>
        </label>
        <ul ref={list} key={query} className="stagger max-h-[52vh] overflow-y-auto p-2">
          {rows.map((r, i) => (
            <li key={r.key}>
              <a
                href={r.href}
                onClick={(e) => {
                  e.preventDefault();
                  go(r.href);
                }}
                onMouseMove={() => setActive(i)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${i === active ? "bg-fg/8" : ""}`}
                style={{ ["--hue" as string]: r.hue }}
              >
                <span className="hue-chip size-2 shrink-0 rounded-full" style={{ background: "currentColor" }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{r.title}</span>
                  <span className="block truncate text-xs text-muted">{r.sub}</span>
                </span>
                {r.badge && <span className="hidden shrink-0 text-xs text-muted sm:block">{r.badge}</span>}
                {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-muted" />}
              </a>
            </li>
          ))}
          {rows.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-muted">
              {items ? "Nothing matches." : "Loading…"}
            </li>
          )}
        </ul>
      </dialog>
    </>
  );
}
