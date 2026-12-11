// One MCP server, written out for each common client.
//
// Syntax checked against each vendor's docs on 2026-12-10:
//   Claude Code  code.claude.com/docs/en/mcp
//   Codex        learn.chatgpt.com/docs/extend/mcp
//   VS Code      code.visualstudio.com/docs/agent-customization/mcp-servers
//   Cursor       docs.grok.com/build/agents-window/mcp (file paths and deeplink still use "cursor")
// When one of them changes, this file is the only place to update.

export type McpServer = {
  name: string;
  /** Remote (Streamable HTTP) server. */
  url?: string;
  headers?: Record<string, string>;
  /** Local (stdio) server: the program and its arguments. */
  command?: string;
  args?: string[];
  env?: Record<string, string>;
};

export type ClientCommand = { label: string; command: string; hint?: string };

const NAME = /^[A-Za-z0-9_-]{1,40}$/;

/** Quote one shell word only when it needs it. */
function word(s: string) {
  if (/^[A-Za-z0-9_@%+=:,./<>-]+$/.test(s)) return s;
  return s.includes('"') ? `'${s}'` : `"${s}"`;
}
const has = (o?: Record<string, string>) => !!o && Object.keys(o).length > 0;
const pretty = (o: unknown) => JSON.stringify(o, null, 2);

/** Shell-like split that keeps quoted text together. Returns null on unbalanced quotes. */
function tokens(cmd: string) {
  const out: string[] = [];
  let cur = "";
  let quote: string | null = null;
  let open = false;
  for (const c of cmd) {
    if (quote) {
      if (c === quote) quote = null;
      else cur += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      open = true;
    } else if (/\s/.test(c)) {
      if (cur || open) out.push(cur);
      cur = "";
      open = false;
    } else cur += c;
  }
  if (quote) return null;
  if (cur || open) out.push(cur);
  return out;
}

const strings = (o: unknown): Record<string, string> | undefined => {
  if (!o || typeof o !== "object") return undefined;
  const e = Object.entries(o as Record<string, unknown>).filter(([, v]) => typeof v === "string") as [string, string][];
  return e.length ? Object.fromEntries(e) : undefined;
};

/**
 * Read a `claude mcp add ...` or `claude mcp add-json ...` command back into a server
 * description. Returns null for anything it does not fully understand, so no variant is
 * ever generated from a guess.
 */
export function parseClaudeMcpAdd(command: string): McpServer | null {
  const t = tokens(command);
  if (!t || t[0] !== "claude" || t[1] !== "mcp") return null;

  if (t[2] === "add-json") {
    const rest = t.slice(3).filter((x, i, a) => !(x === "-s" || x === "--scope" || a[i - 1] === "-s" || a[i - 1] === "--scope"));
    if (rest.length !== 2 || !NAME.test(rest[0])) return null;
    try {
      const j = JSON.parse(rest[1]) as Record<string, unknown>;
      if (typeof j.url === "string") return { name: rest[0], url: j.url, headers: strings(j.headers) };
      if (typeof j.command === "string")
        return {
          name: rest[0],
          command: j.command,
          args: Array.isArray(j.args) ? j.args.map(String) : [],
          env: strings(j.env),
        };
    } catch {}
    return null;
  }
  if (t[2] !== "add") return null;

  const pos: string[] = [];
  const headers: Record<string, string> = {};
  const env: Record<string, string> = {};
  let transport = "";
  let after: string[] | null = null;
  for (let i = 3; i < t.length; i++) {
    const a = t[i];
    if (a === "--") {
      after = t.slice(i + 1);
      break;
    }
    if (a === "--transport" || a === "-t") transport = t[++i] ?? "";
    else if (a === "--scope" || a === "-s") i++;
    else if (a === "--header" || a === "-H") {
      const m = /^([^:]+):\s*(.*)$/.exec(t[++i] ?? "");
      if (!m) return null;
      headers[m[1].trim()] = m[2];
    } else if (a === "--env" || a === "-e") {
      // Variadic: takes every following KEY=value.
      while (/^[A-Za-z_][A-Za-z0-9_]*=/.test(t[i + 1] ?? "")) {
        const [k, ...v] = t[++i].split("=");
        env[k] = v.join("=");
      }
    } else if (a.startsWith("-") && !pos.length) return null;
    else if (a.startsWith("--")) return null;
    else pos.push(a);
  }
  const name = pos[0];
  if (!name || !NAME.test(name)) return null;

  if (!after && /^https:\/\//.test(pos[1] ?? "") && pos.length === 2) {
    if (transport && transport !== "http") return null; // sse is deprecated; do not spread it
    return { name, url: pos[1], ...(has(headers) ? { headers } : {}) };
  }
  if (transport && transport !== "stdio") return null;
  const run = after ?? pos.slice(1);
  if (!run.length || has(headers)) return null;
  return { name, command: run[0], args: run.slice(1), ...(has(env) ? { env } : {}) };
}

const entry = (s: McpServer, withType: boolean) =>
  s.url
    ? { ...(withType ? { type: "http" } : {}), url: s.url, ...(has(s.headers) ? { headers: s.headers } : {}) }
    : { command: s.command, args: s.args ?? [], ...(has(s.env) ? { env: s.env } : {}) };

export function claudeCode(s: McpServer): ClientCommand {
  const command = s.url
    ? ["claude mcp add --transport http", s.name, word(s.url), ...Object.entries(s.headers ?? {}).map(([k, v]) => `--header "${k}: ${v}"`)].join(" ")
    : ["claude mcp add", s.name, ...Object.entries(s.env ?? {}).map(([k, v]) => `--env ${word(`${k}=${v}`)}`), "--", word(s.command!), ...(s.args ?? []).map(word)].join(" ");
  return { label: "Claude Code", command };
}

export function codex(s: McpServer): ClientCommand {
  if (s.url && has(s.headers)) {
    // The CLI has no flag for a fixed header, so this one is a config file entry.
    const rows = Object.entries(s.headers!).map(([k, v]) => `${JSON.stringify(k)} = ${JSON.stringify(v)}`);
    return {
      label: "Codex",
      command: `[mcp_servers.${s.name}]\nurl = ${JSON.stringify(s.url)}\nhttp_headers = { ${rows.join(", ")} }`,
      hint: "Add to ~/.codex/config.toml",
    };
  }
  const command = s.url
    ? `codex mcp add ${s.name} --url ${word(s.url)}`
    : ["codex mcp add", s.name, ...Object.entries(s.env ?? {}).map(([k, v]) => `--env ${word(`${k}=${v}`)}`), "--", word(s.command!), ...(s.args ?? []).map(word)].join(" ");
  return { label: "Codex", command };
}

const vscodeConfig = (s: McpServer) => ({ name: s.name, ...(s.url ? {} : { type: "stdio" }), ...entry(s, true) });

export function vscode(s: McpServer): ClientCommand | null {
  const json = JSON.stringify(vscodeConfig(s));
  if (json.includes("'")) return null;
  return {
    label: "VS Code",
    command: `code --add-mcp '${json}'`,
    hint: "Or add the same entry under mcpServers in ~/.copilot/mcp-config.json",
  };
}

export function cursor(s: McpServer): ClientCommand {
  return {
    label: "Cursor",
    command: pretty({ mcpServers: { [s.name]: entry(s, false) } }),
    hint: "Add to ~/.cursor/mcp.json (every project) or .cursor/mcp.json (one project)",
  };
}

export function json(s: McpServer): ClientCommand {
  return {
    label: "JSON",
    command: pretty({ mcpServers: { [s.name]: entry(s, true) } }),
    hint: "Any other client: add this to its MCP configuration file",
  };
}

/** Every client, in the order the tabs are shown. */
export function allClients(s: McpServer): ClientCommand[] {
  return [claudeCode(s), codex(s), vscode(s), cursor(s), json(s)].filter((c): c is ClientCommand => !!c);
}

/** One-click install links, for clients that have them. */
export function installLinks(s: McpServer) {
  const b64 = (text: string) =>
    typeof btoa === "function" ? btoa(text) : Buffer.from(text, "utf8").toString("base64");
  return [
    {
      label: "Add to VS Code",
      href: `vscode:mcp/install?${encodeURIComponent(JSON.stringify(vscodeConfig(s)))}`,
    },
    {
      label: "Add to Cursor",
      href: `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(s.name)}&config=${encodeURIComponent(b64(JSON.stringify(entry(s, false))))}`,
    },
  ];
}
