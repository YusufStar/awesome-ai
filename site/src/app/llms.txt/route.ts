import { getCategories } from "@/lib/content";
import { mcpUrl, repoUrl, site } from "@/lib/site";

// A plain-text version of the whole list for AI assistants and answer engines.
export const dynamic = "force-static";

export function GET() {
  const lines = [`# ${site.name}`, "", `> ${site.description}`, "", `Source: ${repoUrl}`, `MCP server: ${mcpUrl}`, `JSON: ${site.url}/data.json`, ""];
  for (const c of getCategories()) {
    lines.push(`## ${c.title}`, "", c.intro, "");
    for (const s of c.subcategories) {
      lines.push(`### ${s.title}`, "");
      for (const t of s.tools) {
        const tags = t.tags.length ? ` [${t.tags.join(", ")}]` : "";
        lines.push(`- [${t.name}](${t.url}): ${t.description}${tags} Details: ${site.url}${t.path}`);
        for (const i of t.install) lines.push(`  - ${i.label}: \`${i.command}\``);
      }
      lines.push("");
    }
  }
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
