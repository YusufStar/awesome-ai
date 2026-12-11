import { getCategories, getLastUpdated } from "@/lib/content";
import { repoUrl, site } from "@/lib/site";

// The whole list as JSON. Public, and the data source of the MCP server (functions/mcp.ts).
export const dynamic = "force-static";

export function GET() {
  return Response.json({
    name: site.name,
    url: site.url,
    source: repoUrl,
    updated: getLastUpdated(),
    categories: getCategories().map((c) => ({
      slug: c.slug,
      title: c.title,
      intro: c.intro,
      count: c.count,
      sections: c.subcategories.map((s) => s.title),
    })),
    tools: getCategories().flatMap((c) =>
      c.subcategories.flatMap((s) =>
        s.tools.map((t) => ({
          id: t.id,
          name: t.name,
          url: t.url,
          page: `${site.url}${t.path}`,
          description: t.description,
          category: c.slug,
          categoryTitle: c.title,
          section: s.title,
          tags: t.tags,
          install: t.install,
          // Detail text: summary, highlights, useCases, gettingStarted, pricing, requirements,
          // worksWith, limitations, links, maker, license, checked.
          ...t.details,
        })),
      ),
    ),
  });
}
