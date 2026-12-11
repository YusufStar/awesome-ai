import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Tool } from "@/lib/content";
import { CopyCommand } from "./copy-command";
import { Favicon } from "./favicon";
import { GitHubIcon } from "./github-icon";

export const tagTitle: Record<string, string> = {
  OSS: "Open source",
  Free: "Free to use, closed source",
  Freemium: "Free tier plus paid plans",
  Paid: "Paid only",
  NC: "Non-commercial license",
};

export function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <span key={t} className="tag" data-tag={t} title={tagTitle[t]}>
          {t}
        </span>
      ))}
    </div>
  );
}

// The whole card opens the tool's detail page; the corner button goes straight to its site.
export function ToolCard({ tool, hue }: { tool: Tool; hue: number }) {
  return (
    <article
      className="card group flex h-full flex-col gap-3 rounded-2xl p-4"
      style={{ ["--hue" as string]: hue }}
    >
      <div className="flex items-start gap-3">
        <Favicon host={tool.host} github={tool.github} name={tool.name} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium text-fg">
            <Link href={tool.path} className="after:absolute after:inset-0 after:rounded-2xl">
              {tool.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1 truncate text-xs text-muted">
            {tool.github ? (
              <>
                <GitHubIcon className="size-3 shrink-0" />
                <span className="truncate">{tool.github}</span>
              </>
            ) : (
              tool.host
            )}
          </p>
        </div>
        <a
          href={tool.url}
          target="_blank"
          rel="noopener"
          aria-label={`Open ${tool.name} in a new tab`}
          title={`Open ${tool.host}`}
          className="relative z-10 -mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-fg/8 hover:text-fg"
        >
          <ArrowUpRight className="size-4" />
        </a>
      </div>
      <p className="text-sm leading-relaxed text-soft">{tool.description}</p>
      <div className="mt-auto flex flex-col gap-3 pt-1">
        {/* Cards show the commands from the project docs; the other clients are on the detail page. */}
        {tool.install.length > 0 && <CopyCommand install={tool.install.filter((i) => !i.derived)} />}
        <Tags tags={tool.tags} />
      </div>
    </article>
  );
}
