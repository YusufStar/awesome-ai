import { allClients, installLinks } from "./mcp-clients";

// Site-wide settings. Set these in Cloudflare Pages → Settings → Environment variables,
// or edit the fallbacks below.
export const site = {
  name: "Awesome AI",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://awesome-ai.yusufstar.com").replace(/\/$/, ""),
  repo: process.env.NEXT_PUBLIC_GITHUB_REPO ?? "YusufStar/awesome-ai",
  tagline: "AI tools, MCP servers, agent skills and open models, sorted by category.",
  description:
    "A curated, weekly-updated directory of AI tools, MCP servers, agent skills and open models, with copy-paste setup commands. Coding agents, image, video, audio, 3D and game development. Open source on GitHub.",
};

export const repoUrl = `https://github.com/${site.repo}`;

// The list as an MCP server (see functions/mcp.ts).
export const mcpUrl = `${site.url}/mcp`;
const mcpServer = { name: "awesome-ai", url: mcpUrl };
// One entry per client: Claude Code, Codex, VS Code, Cursor, and plain JSON for the rest.
export const mcpInstall = allClients(mcpServer);
export const mcpInstallLinks = installLinks(mcpServer);
