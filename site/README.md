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

The project name and output folder are in `wrangler.toml`.

First time only:

```bash
npx wrangler login
npx wrangler pages project create awesome-ai-tr --production-branch main
```

Every deploy:

```bash
npm run deploy
```

That builds the site and uploads `out/` together with `functions/`. The live site is served on the custom domain `https://awesome-ai.yusufstar.com` (Cloudflare Pages → Custom domains). Use a custom domain: `*.pages.dev` is blocked by some networks, including ISPs in Türkiye.

If the address or the repository is different from the defaults, set them before building (or change the defaults in `src/lib/site.ts`):

| Name | Default |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://awesome-ai.yusufstar.com` |
| `NEXT_PUBLIC_GITHUB_REPO` | `YusufStar/awesome-ai` |

The same address appears in the repository `README.md` (the MCP setup commands at the top). Update it there too.

## Deploy on every push

`.github/workflows/deploy.yml` runs `npm run deploy` on each push to `main`, so the weekly list update goes live by itself. It stays idle until the repository has these two secrets (Settings → Secrets and variables → Actions):

| Secret | Where to find it |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare dashboard → My Profile → API Tokens → Create Token → "Cloudflare Pages: Edit" |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard → Workers & Pages, right-hand column |

## The MCP server

`functions/mcp.ts` is a Cloudflare Pages Function at `/mcp`. It is stateless and read-only: it answers MCP requests from `/data.json`, the file the build generates. The setup commands for each client (Claude Code, Codex, VS Code, Cursor, JSON) are generated in `src/lib/mcp-clients.ts`; when a client changes its syntax, that file is the only place to update.
