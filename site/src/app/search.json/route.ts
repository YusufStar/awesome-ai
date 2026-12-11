import { getAllTools } from "@/lib/content";

// Small search index for the command palette.
export const dynamic = "force-static";

export function GET() {
  return Response.json(
    getAllTools().map((t) => ({
      n: t.name,
      d: t.description,
      p: t.path,
      c: t.category,
      s: t.subcategory,
      t: t.tags,
    })),
  );
}
