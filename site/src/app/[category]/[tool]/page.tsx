import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Cpu,
  CreditCard,
  Download,
  FileText,
  Globe,
  History,
  Info,
  MessagesSquare,
  Play,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyCommand } from "@/components/copy-command";
import { Favicon } from "@/components/favicon";
import { GitHubIcon } from "@/components/github-icon";
import { JsonLd } from "@/components/json-ld";
import { Tags, ToolCard, tagTitle } from "@/components/tool-card";
import { categoryMeta } from "@/lib/categories";
import { formatDate, getAllTools, getCategory, getLastUpdated, getTool, withoutDetails } from "@/lib/content";
import { repoUrl, site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllTools().map((t) => ({ category: t.category, tool: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[category]/[tool]">): Promise<Metadata> {
  const { category, tool } = await params;
  const t = getTool(category, tool);
  if (!t) return {};
  const parts = ["what it is", t.details?.pricing ? "pricing" : "links", ...(t.install.length ? ["setup"] : [])];
  const title = `${t.name}: ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  const description = (t.details?.summary ?? t.description).slice(0, 300);
  return {
    title,
    description,
    alternates: { canonical: t.path },
    openGraph: { title: `${t.name} · ${t.categoryTitle}`, description, url: t.path, type: "article" },
  };
}

const linkMeta: Record<string, { label: string; icon: React.ReactNode }> = {
  website: { label: "Website", icon: <Globe className="size-4" /> },
  github: { label: "GitHub", icon: <GitHubIcon /> },
  docs: { label: "Documentation", icon: <BookOpen className="size-4" /> },
  huggingface: { label: "Hugging Face", icon: <ArrowUpRight className="size-4" /> },
  paper: { label: "Paper", icon: <FileText className="size-4" /> },
  demo: { label: "Demo", icon: <Play className="size-4" /> },
  pricing: { label: "Pricing", icon: <CreditCard className="size-4" /> },
  changelog: { label: "Changelog", icon: <History className="size-4" /> },
  community: { label: "Community", icon: <MessagesSquare className="size-4" /> },
  download: { label: "Download", icon: <Download className="size-4" /> },
};
const linkOrder = ["website", "github", "docs", "download", "pricing", "huggingface", "demo", "paper", "changelog", "community"];

const isHttp = (u: unknown): u is string => typeof u === "string" && /^https?:\/\//.test(u);
const pretty = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export default async function ToolPage({ params }: PageProps<"/[category]/[tool]">) {
  const { category, tool } = await params;
  const t = getTool(category, tool);
  const c = getCategory(category);
  if (!t || !c) notFound();

  const { hue } = categoryMeta(c.slug);
  const d = t.details;

  // Reference links: the entry's own URL first, then whatever the details file adds.
  const links: { key: string; url: string }[] = [];
  const add = (key: string, url: unknown) => {
    if (isHttp(url) && !links.some((l) => pretty(l.url) === pretty(url))) links.push({ key, url });
  };
  add(t.github ? "github" : "website", t.url);
  for (const key of linkOrder) add(key, d?.links?.[key]);
  for (const [key, url] of Object.entries(d?.links ?? {})) add(key, url);
  const rank = (key: string) => (linkOrder.includes(key) ? linkOrder.indexOf(key) : linkOrder.length);
  links.sort((a, b) => rank(a.key) - rank(b.key));

  const primary = links.find((l) => l.key === "website") ?? links[0];
  const siblings = c.subcategories.find((s) => s.title === t.subcategory)?.tools ?? [];
  const others = siblings.filter((x) => x.id !== t.id);
  const sameSection = others.length >= 3;
  const related = (
    sameSection ? others : [...others, ...c.subcategories.flatMap((s) => (s.title === t.subcategory ? [] : s.tools))]
  ).slice(0, 6);

  const facts = [
    ["Category", <Link key="c" href={`/${c.slug}`} className="hover:underline">{c.title}</Link>],
    ["Section", t.subcategory],
    ["Made by", d?.maker],
    ["License", d?.license],
    ["Pricing", t.tags.filter((g) => g !== "NC").map((g) => tagTitle[g] ?? g).join(", ")],
    ["Commercial use", t.tags.includes("NC") ? "Restricted: non-commercial license" : null],
  ].filter(([, v]) => v) as [string, React.ReactNode][];

  // The page is built from whatever the details file has, so a thin entry simply shows fewer sections.
  const has = (list?: string[]): list is string[] => Array.isArray(list) && list.length > 0;
  const setupChecked = t.install.map((i) => i.approved).sort().at(-1);
  const sections: { id: string; title: string; body: React.ReactNode }[] = [];

  if (d?.summary)
    sections.push({
      id: "about",
      title: `What ${t.name} is`,
      body: <p className="mt-3 text-[17px] leading-relaxed text-soft">{d.summary}</p>,
    });

  if (has(d?.useCases))
    sections.push({
      id: "good-for",
      title: "Good for",
      body: (
        <ul className="stagger mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {d.useCases.map((u) => (
            <li key={u} className="flex gap-3 text-[15px] leading-relaxed text-soft">
              <span className="hue-chip mt-0.5 grid size-5 shrink-0 place-items-center rounded-full">
                <Check className="size-3" strokeWidth={3} />
              </span>
              {u}
            </li>
          ))}
        </ul>
      ),
    });

  if (has(d?.highlights))
    sections.push({
      id: "highlights",
      title: "Highlights",
      body: (
        <ul className="stagger mt-4 grid gap-2 sm:grid-cols-2">
          {d.highlights.map((h) => (
            <li key={h} className="flex gap-3 rounded-xl border border-line px-4 py-3 text-sm text-soft">
              <span className="hue-text mt-1.5 size-1.5 shrink-0 rounded-full bg-current" />
              {h}
            </li>
          ))}
        </ul>
      ),
    });

  if (t.install.length > 0 || has(d?.gettingStarted))
    sections.push({
      id: "setup",
      title: "Get started",
      body: (
        <>
          {t.install.length > 0 && (
            <div className="mt-4">
              <CopyCommand install={t.install} size="lg" />
              <p className="mt-2 flex gap-2 text-xs leading-relaxed text-muted">
                <ShieldCheck className="mt-px size-3.5 shrink-0 text-ok" />
                <span>
                  Copied from the project&apos;s own documentation and checked by a maintainer
                  {setupChecked ? ` on ${formatDate(setupChecked)}` : ""}. Read what a command does before you run
                  it.
                </span>
              </p>
            </div>
          )}
          {has(d?.gettingStarted) && (
            <ol className="stagger mt-6 space-y-4">
              {d.gettingStarted.map((step, n) => (
                <li key={step} className="flex gap-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line font-mono text-xs text-muted">
                    {n + 1}
                  </span>
                  <p className="pt-0.5 text-[15px] leading-relaxed text-soft">{step}</p>
                </li>
              ))}
            </ol>
          )}
        </>
      ),
    });

  if (d?.pricing || d?.requirements)
    sections.push({
      id: "pricing",
      title: d.pricing && d.requirements ? "Pricing and requirements" : d.pricing ? "Pricing" : "Requirements",
      body: (
        <div className="stagger mt-4 grid gap-3 sm:grid-cols-2">
          {d.pricing && (
            <div className="rounded-xl border border-line p-5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <CreditCard className="size-4 text-muted" />
                Pricing
              </p>
              <p className="mt-2 text-sm leading-relaxed text-soft">{d.pricing}</p>
              {isHttp(d.links?.pricing) && (
                <a
                  href={d.links.pricing}
                  target="_blank"
                  rel="noopener"
                  className="mt-3 inline-flex items-center gap-1 text-sm text-fg underline-offset-4 hover:underline"
                >
                  Current prices <ArrowUpRight className="size-3.5" />
                </a>
              )}
            </div>
          )}
          {d.requirements && (
            <div className="rounded-xl border border-line p-5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Cpu className="size-4 text-muted" />
                What you need
              </p>
              <p className="mt-2 text-sm leading-relaxed text-soft">{d.requirements}</p>
            </div>
          )}
        </div>
      ),
    });

  if (has(d?.worksWith))
    sections.push({
      id: "works-with",
      title: "Works with",
      body: (
        <ul className="stagger mt-4 flex flex-wrap gap-2">
          {d.worksWith.map((w) => (
            <li key={w} className="rounded-full border border-line px-3 py-1.5 text-sm text-soft">
              {w}
            </li>
          ))}
        </ul>
      ),
    });

  if (has(d?.limitations))
    sections.push({
      id: "good-to-know",
      title: "Good to know",
      body: (
        <ul className="stagger mt-4 space-y-2">
          {d.limitations.map((l) => (
            <li key={l} className="flex gap-3 rounded-xl bg-fg/[0.04] px-4 py-3 text-sm leading-relaxed text-soft">
              <Info className="mt-0.5 size-4 shrink-0 text-muted" />
              {l}
            </li>
          ))}
        </ul>
      ),
    });

  sections.push({
    id: "links",
    title: "Links",
    body: (
      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {links.map((l) => (
          <li key={l.url}>
            <a
              href={l.url}
              target="_blank"
              rel="noopener"
              className="group flex items-center gap-3 px-4 py-3 transition hover:bg-fg/5"
            >
              <span className="text-muted">{linkMeta[l.key]?.icon ?? <ArrowUpRight className="size-4" />}</span>
              <span className="w-32 shrink-0 text-sm font-medium capitalize">{linkMeta[l.key]?.label ?? l.key}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{pretty(l.url)}</span>
              <ArrowUpRight className="size-4 shrink-0 text-muted transition group-hover:text-fg" />
            </a>
          </li>
        ))}
      </ul>
    ),
  });

  return (
    <div style={{ ["--hue" as string]: hue }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: site.name, item: site.url },
                { "@type": "ListItem", position: 2, name: c.title, item: `${site.url}/${c.slug}` },
                { "@type": "ListItem", position: 3, name: t.name, item: `${site.url}${t.path}` },
              ],
            },
            {
              "@type": "SoftwareApplication",
              name: t.name,
              description: d?.summary ?? t.description,
              url: primary.url,
              applicationCategory: c.title,
              sameAs: links.map((l) => l.url),
              ...(d?.maker ? { author: { "@type": "Organization", name: d.maker } } : {}),
              ...(d?.license ? { license: d.license } : {}),
              ...(has(d?.highlights) ? { featureList: d.highlights } : {}),
              ...(t.tags.includes("OSS") || t.tags.includes("Free")
                ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }
                : {}),
            },
          ],
        }}
      />

      <section className="relative overflow-hidden border-b border-line">
        <div
          className="absolute left-1/4 top-0 h-64 w-[40rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
          style={{ background: `radial-gradient(closest-side, hsl(${hue} 85% 60% / 0.55), transparent)` }}
          aria-hidden="true"
        />
        <div className="grid-bg absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 pb-12 pt-12 sm:pt-16">
          <nav aria-label="Breadcrumb" className="rise flex flex-wrap items-center gap-1 text-sm text-muted">
            <Link href="/" className="hover:text-fg">
              {site.name}
            </Link>
            <ChevronRight className="size-3.5" />
            <Link href={`/${c.slug}`} className="hover:text-fg">
              {c.title}
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-fg">{t.name}</span>
          </nav>

          <div className="rise mt-8 flex items-start gap-5" style={{ ["--i" as string]: 1 }}>
            <Favicon host={t.host} github={t.github} name={t.name} size="lg" />
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">{t.name}</h1>
              <p className="mt-2 text-sm text-muted">
                {d?.maker ? `${d.maker} · ` : ""}
                {t.subcategory}
              </p>
            </div>
          </div>

          <p className="rise mt-6 max-w-3xl text-lg leading-relaxed text-soft" style={{ ["--i" as string]: 2 }}>
            {t.description}
          </p>

          <div className="rise mt-6 flex flex-wrap items-center gap-3" style={{ ["--i" as string]: 3 }}>
            <a
              href={primary.url}
              target="_blank"
              rel="noopener"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-inverse px-5 text-sm font-medium text-inverse-fg transition hover:opacity-90"
            >
              {primary.key === "github" ? <GitHubIcon /> : <Globe className="size-4" />}
              {primary.key === "github" ? "View on GitHub" : `Visit ${pretty(primary.url).split("/")[0]}`}
              <ArrowUpRight className="size-4" />
            </a>
            {links
              .filter((l) => l !== primary && (l.key === "github" || l.key === "docs"))
              .map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm transition hover:border-line-strong hover:bg-fg/5"
                >
                  {linkMeta[l.key]?.icon}
                  {linkMeta[l.key]?.label}
                </a>
              ))}
            <Tags tags={t.tags} />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-12 px-4 pt-12 lg:grid-cols-[1fr_280px]">
        <div className="stagger min-w-0 space-y-12">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="text-xl font-semibold tracking-tight">{s.title}</h2>
              {s.body}
            </section>
          ))}
        </div>

        <aside className="rise" style={{ ["--i" as string]: 3 }}>
          <div className="space-y-6 lg:sticky lg:top-24">
            <dl className="divide-y divide-line rounded-xl border border-line text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="shrink-0 text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>

            {sections.length > 2 && (
              <nav aria-label="On this page" className="hidden text-sm lg:block">
                <p className="mb-2 px-4 font-mono text-[11px] uppercase tracking-widest text-muted">On this page</p>
                <ul className="border-l border-line">
                  {sections.map((s) => (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className="-ml-px block border-l border-transparent px-4 py-1.5 text-muted transition hover:border-fg hover:text-fg"
                      >
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            <p className="text-xs leading-relaxed text-muted">
              Checked against the official sources on {formatDate(d?.checked ?? getLastUpdated())}. Something wrong
              or out of date?{" "}
              <a
                href={`${repoUrl}/issues/new?template=report-problem.yml&title=${encodeURIComponent(t.name)}`}
                className="text-fg underline-offset-4 hover:underline"
              >
                Report it
              </a>
              .
            </p>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pt-24">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight">
              {sameSection ? `Alternatives: ${t.subcategory}` : `More in ${c.title}`}
            </h2>
            <Link href={`/${c.slug}`} className="text-sm text-muted hover:text-fg">
              All {c.count}
            </Link>
          </div>
          <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <ToolCard key={r.id} tool={withoutDetails(r)} hue={hue} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
