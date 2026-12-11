import type { MetadataRoute } from "next";
import { getAllTools, getCategories, getLastUpdated } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = getLastUpdated() || undefined;
  return [
    { url: site.url, lastModified, changeFrequency: "weekly", priority: 1 },
    ...getCategories().map((c) => ({
      url: `${site.url}/${c.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    { url: `${site.url}/connect`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    ...getAllTools().map((t) => ({
      url: `${site.url}${t.path}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${site.url}/changelog`, lastModified, changeFrequency: "weekly", priority: 0.5 },
  ];
}
