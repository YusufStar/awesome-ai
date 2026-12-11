import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StarCta } from "@/components/chrome";
import { JsonLd } from "@/components/json-ld";
import { ToolCard } from "@/components/tool-card";
import { categoryMeta } from "@/lib/categories";
import { formatDate, getCategories, getCategory, getLastUpdated, withoutDetails } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return getCategories().map((c) => ({ category: c.slug }));
}

const year = () => new Date().getUTCFullYear();

export async function generateMetadata({ params }: PageProps<"/[category]">): Promise<Metadata> {
  const { category } = await params;
  const c = getCategory(category);
  if (!c) return {};
  const title = `Best ${c.title} (${year()})`;
  const names = c.subcategories
    .flatMap((s) => s.tools)
    .slice(0, 4)
    .map((t) => t.name)
    .join(", ");
  const description = `${c.count} hand-picked entries, including ${names}. ${c.intro} With summaries, links and setup commands. Reviewed weekly.`;
  return {
    title,
    description,
    alternates: { canonical: `/${c.slug}` },
    openGraph: { title, description, url: `/${c.slug}`, type: "website" },
  };
}

export default async function CategoryPage({ params }: PageProps<"/[category]">) {
  const { category } = await params;
  const c = getCategory(category);
  if (!c) notFound();

  const { icon: Icon, hue } = categoryMeta(c.slug);
  const others = getCategories().filter((o) => o.slug !== c.slug);
  const tools = c.subcategories.flatMap((s) => s.tools);
  const url = `${site.url}/${c.slug}`;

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
                { "@type": "ListItem", position: 2, name: c.title, item: url },
              ],
            },
            {
              "@type": "ItemList",
              name: c.title,
              numberOfItems: tools.length,
              itemListElement: tools.map((t, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: t.name,
                url: `${site.url}${t.path}`,
              })),
            },
          ],
        }}
      />

      <section className="relative overflow-hidden border-b border-line">
        <div
          className="absolute left-1/2 top-0 h-72 w-[48rem] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
          style={{ background: `radial-gradient(closest-side, hsl(${hue} 85% 60% / 0.55), transparent)` }}
          aria-hidden="true"
        />
        <div className="grid-bg absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 sm:pt-20">
          <nav aria-label="Breadcrumb" className="rise flex items-center gap-1 text-sm text-muted">
            <Link href="/" className="hover:text-fg">
              {site.name}
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-fg">{c.title}</span>
          </nav>
          <div className="rise mt-8 flex items-center gap-4" style={{ ["--i" as string]: 1 }}>
            <span className="hue-chip grid size-14 shrink-0 place-items-center rounded-2xl">
              <Icon className="size-7" />
            </span>
            <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-6xl">{c.title}</h1>
          </div>
          <p className="rise mt-5 max-w-2xl text-lg leading-relaxed text-muted" style={{ ["--i" as string]: 2 }}>
            {c.intro}
          </p>
          <p className="rise mt-4 font-mono text-xs text-muted" style={{ ["--i" as string]: 3 }}>
            {c.count} entries · {c.subcategories.length} sections · updated {formatDate(getLastUpdated())}
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-12 px-4 pt-12 lg:grid-cols-[200px_1fr]">
        <aside className="hidden lg:block">
          <nav aria-label="Sections" className="sticky top-24 space-y-1 text-sm">
            <p className="mb-3 font-mono text-xs uppercase tracking-widest text-muted">On this page</p>
            {c.subcategories.map((s) => (
              <a
                key={s.slug}
                href={`#${s.slug}`}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-muted transition hover:bg-fg/5 hover:text-fg"
              >
                {s.title}
                <span className="font-mono text-xs tabular-nums opacity-60">{s.tools.length}</span>
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-16">
          {c.subcategories.map((s) => (
            <section key={s.slug} id={s.slug} className="scroll-mt-24">
              <h2 className="reveal mb-5 flex items-baseline gap-3 text-2xl font-semibold tracking-tight">
                {s.title}
                <span className="font-mono text-sm font-normal text-muted">{s.tools.length}</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {s.tools.map((t) => (
                  <div key={t.id} className="reveal">
                    <ToolCard tool={withoutDetails(t)} hue={hue} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 pt-28">
        <h2 className="reveal mb-6 text-xl font-semibold tracking-tight">Explore other categories</h2>
        <div className="flex flex-wrap gap-2">
          {others.map((o) => {
            const m = categoryMeta(o.slug);
            return (
              <Link
                key={o.slug}
                href={`/${o.slug}`}
                className="card inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"
                style={{ ["--hue" as string]: m.hue }}
              >
                <m.icon className="hue-text size-4" />
                {o.title}
                <span className="font-mono text-xs text-muted">{o.count}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-20">
        <StarCta />
      </div>
    </div>
  );
}
