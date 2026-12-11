# Awesome AI website

Static Next.js site built from the repository's `README.md`, `data/` and `CHANGELOG.md`, plus the MCP server in `functions/mcp.ts`. Editing the list is enough: the site is rebuilt from those files.

## Develop

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # checks the setup commands, then writes the static site to out/
npm run preview   # the built site and the MCP server on http://localhost:8788
```

`npm run build` first runs `node ../scripts/commands.mjs check`. A setup command that fails the lint stops the build; one that is not approved yet is left out of the site. See [SECURITY.md](../SECURITY.md).

## Deploy to Cloudflare Pages

The site is deployed by Cloudflare Pages' Git integration: every push to `main` is built and goes live by itself, so the weekly list update needs no extra step. The project (`awesome-ai-tr`) uses these build settings (Workers & Pages → the project → Settings → Build):

| Setting | Value |
|---|---|
| Root directory | `site` |
| Build command | `npm run build` |
| Build output directory | `out` |

Cloudflare clones the whole repository, so the build can read `../README.md`, `../data` and `../scripts`. `functions/` (the MCP server) is deployed with the site. Node comes from `.nvmrc`.

The site is served on the custom domain `https://awesome-ai.yusufstar.com` (the project → Custom domains). Keep a custom domain: `*.pages.dev` is blocked by some networks, including ISPs in Türkiye.

If the address or the repository is different from the defaults, set them as environment variables in the project settings (or change the defaults in `src/lib/site.ts`):

| Name | Default |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://awesome-ai.yusufstar.com` |
| `NEXT_PUBLIC_GITHUB_REPO` | `YusufStar/awesome-ai` |

The same address appears in the repository `README.md` (the MCP setup commands at the top). Update it there too.

To deploy by hand from your machine instead (project name and output folder are in `wrangler.toml`):

```bash
npx wrangler login
npm run deploy
```

## The MCP server

`functions/mcp.ts` is a Cloudflare Pages Function at `/mcp`. It is stateless and read-only: it answers MCP requests from `/data.json`, the file the build generates. The setup commands for each client (Claude Code, Codex, VS Code, Cursor, JSON) are generated in `src/lib/mcp-clients.ts`; when a client changes its syntax, that file is the only place to update.
