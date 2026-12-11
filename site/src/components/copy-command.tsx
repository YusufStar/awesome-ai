"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import type { Command } from "@/lib/content";

// A setup command with a copy button. With several variants (npm / Homebrew, macOS / Windows,
// Claude Code / Codex / Cursor) the labels become tabs. A variant may be a config file entry
// instead of a one-line command; it then shows as a block with a note on where it goes.
export function CopyCommand({ install, size = "sm" }: { install: Command[]; size?: "sm" | "lg" }) {
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = install[Math.min(index, install.length - 1)];
  if (!current) return null;
  const lg = size === "lg";
  const block = current.command.includes("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="relative z-10 overflow-hidden rounded-lg border border-line bg-code">
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line px-1.5 py-1">
        {install.map((it, i) => (
          <button
            key={it.label + i}
            type="button"
            onClick={() => setIndex(i)}
            aria-pressed={i === index}
            disabled={install.length === 1}
            className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] transition ${
              i === index ? "bg-fg/8 text-fg" : "text-muted hover:text-fg"
            } disabled:cursor-default disabled:bg-transparent disabled:text-muted`}
          >
            {it.label}
          </button>
        ))}
      </div>
      <div className={`flex gap-2 ${block ? "items-start" : "items-center"} ${lg ? "px-4 py-3" : "px-2.5 py-2"}`}>
        {!block && (
          <span className="select-none font-mono text-xs text-accent" aria-hidden="true">
            {current.command.startsWith("/") ? ">" : "$"}
          </span>
        )}
        <code
          key={current.command}
          className={`fade no-scrollbar flex-1 overflow-x-auto font-mono text-fg ${
            block ? "whitespace-pre leading-relaxed" : "whitespace-nowrap"
          } ${lg ? "text-sm" : "text-xs"}`}
        >
          {current.command}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : `Copy the ${current.label} ${block ? "entry" : "command"}`}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted transition hover:bg-fg/8 hover:text-fg"
        >
          {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      {current.hint && (
        <p
          key={current.hint}
          className={`fade border-t border-line text-muted ${lg ? "px-4 py-2 text-xs" : "px-2.5 py-1.5 text-[11px]"}`}
        >
          {current.hint}
        </p>
      )}
    </div>
  );
}
