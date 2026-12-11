import { ImageResponse } from "next/og";
import { getAllTools, getCategories } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export const alt = `${site.name}: AI tools, MCP servers and agent skills`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const tools = getAllTools().length;
  const cats = getCategories().slice(0, 8);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#08080b",
          backgroundImage:
            "radial-gradient(circle at 15% 0%, rgba(132,204,22,0.28), transparent 45%), radial-gradient(circle at 90% 10%, rgba(20,184,166,0.25), transparent 40%)",
          color: "#ededf0",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 32, fontWeight: 600 }}>
          <svg width="52" height="52" viewBox="0 0 32 32">
            <circle cx="11" cy="19" r="6.25" fill="none" stroke="#fff" strokeWidth="3.5" />
            <rect x="17.25" y="11" width="3.5" height="16" rx="0.6" fill="#fff" />
            <rect x="24.25" y="11" width="3.5" height="16" rx="0.6" fill="#fff" />
            <circle cx="26" cy="5.75" r="2.4" fill="#c5f24a" />
          </svg>
          awesome/ai
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 80, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>
            Everything worth knowing in AI.
          </div>
          <div style={{ marginTop: 24, fontSize: 30, color: "#a1a1b0" }}>
            {`${tools} tools, MCP servers and agent skills · setup commands · updated weekly`}
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {cats.map((c) => (
            <div
              key={c.slug}
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.16)",
                fontSize: 22,
                color: "#d4d4dc",
              }}
            >
              {c.title}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
