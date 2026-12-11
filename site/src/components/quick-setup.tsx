"use client";

import { ArrowRight, Check, Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Command } from "@/lib/content";

// The hero terminal: how to add this list to your AI, one tab per client.
export function QuickSetup({ clients, tools }: { clients: Command[]; tools: string[] }) {
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = clients[index];
  if (!current) return null;
  const block = current.command.includes("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-code text-left shadow-2xl shadow-black/10">
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="size-2.5 rounded-full bg-fg/15" />
          <i className="size-2.5 rounded-full bg-fg/15" />
          <i className="size-2.5 rounded-full bg-fg/15" />
        </span>
        <div className="no-scrollbar flex flex-1 gap-1 overflow-x-auto" role="tablist" aria-label="Your AI client">
          {clients.map((it, i) => (
            <button
              key={it.label}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-xs transition ${
                i === index ? "bg-fg/8 text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 py-5">
        <p className="font-mono text-xs text-muted"># Add this list to {current.label === "JSON" ? "any MCP client" : current.label}</p>
        {/* Fixed height so switching between a one-liner and a JSON block does not move the page. */}
        <div className="mt-2 flex items-start gap-3">
          {!block && (
            <span className="select-none pt-0.5 font-mono text-sm text-accent" aria-hidden="true">
              $
            </span>
          )}
          <code
            key={current.label}
            className={`fade flex-1 font-mono text-sm leading-relaxed text-fg ${
              block ? "no-scrollbar overflow-x-auto whitespace-pre" : "caret break-all"
            }`}
          >
            {current.command}
          </code>
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? "Copied" : `Copy for ${current.label}`}
            className="grid size-8 shrink-0 place-items-center rounded-md border border-line text-muted transition hover:border-line-strong hover:text-fg"
          >
            {copied ? <Check className="size-4 text-ok" /> : <Copy className="size-4" />}
          </button>
        </div>
        <p key={current.hint ?? "none"} className="fade mt-3 text-xs text-muted">
          {current.hint ?? "Run it once. No account, no API key."}
        </p>
        {/* A one-line command leaves room: show what to do next. The block keeps the box one height. */}
        <div className={`mt-4 border-t border-dashed border-line pt-4 font-mono text-xs leading-relaxed ${block ? "hidden" : ""}`}>
          <p className="text-muted"># then ask your assistant</p>
          <p className="mt-1 text-soft">
            <span className="select-none text-accent">&gt; </span>
            Find an MCP server for Postgres and set it up.
          </p>
          <p className="text-soft">
            <span className="select-none text-accent">&gt; </span>
            Which skills help with frontend design? Install the best one.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-5 py-3">
        <ul className="flex flex-1 flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-muted">
          {tools.map((t) => (
            <li key={t}>
              <span className="text-accent">ƒ</span> {t}
            </li>
          ))}
        </ul>
        <Link href="/connect" className="group inline-flex items-center gap-1 text-xs text-muted transition hover:text-fg">
          What your AI can do with it
          <ArrowRight className="size-3 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
