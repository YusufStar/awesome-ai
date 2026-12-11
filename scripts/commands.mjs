#!/usr/bin/env node
// Setup-command safety for the list.
//
// The website and the MCP server hand setup commands to people and to AI agents that may
// run them. A command therefore reaches them only if it is (1) in README.md, (2) passes the
// lint below, and (3) is recorded, character for character, in data/commands.json, which
// only maintainers change. A pull request that edits a command in the README changes nothing
// on the site until a maintainer has checked the command against the project's own docs and
// run `approve`.
//
//   node scripts/commands.mjs check              lint everything, list what is waiting for approval
//   node scripts/commands.mjs check --strict     same, but unapproved commands are errors
//   node scripts/commands.mjs approve <text>...  approve waiting commands whose entry name or URL contains <text>
//   node scripts/commands.mjs approve --all      approve every waiting command
//   node scripts/commands.mjs approve --all --trust-hosts   also record the hosts those commands load from
//
// No dependencies: runs on plain Node 20+.

import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const README = join(ROOT, "README.md");
const LOCK = join(ROOT, "data", "commands.json");
const DETAILS = join(ROOT, "data", "details");

const ENTRY = /^- \[(.+?)\]\((\S+?)\) - /;
const SETUP_LINE = /^\s+- ([^`:]+):\s*`(.*)`\s*$/;
const LABEL = /^[A-Za-z0-9][A-Za-z0-9 ./()+-]{0,23}$/;
const MAX_LENGTH = 400;
const MAX_PER_ENTRY = 3;

// The first word of every part of a command must be one of these.
const PROGRAMS = new Set([
  "pip", "pip3", "pipx", "python", "python3", "py", "uv", "uvx", "conda",
  "npm", "npx", "pnpm", "yarn", "bun", "bunx",
  "claude", "/plugin", "/init", "codex", "copilot", "gemini", "gh",
  "git", "brew", "winget", "scoop", "cargo", "go", "dotnet", "Install-Package", "flatpak",
  "docker", "ollama", "openupm", "comfy", "hf",
  "curl", "irm", "powershell", "pwsh",
]);
// Never allowed as a word anywhere in a command.
const BANNED_WORDS = new Set([
  "sudo", "su", "doas", "rm", "rmdir", "del", "chmod", "chown", "eval", "exec", "source", "base64",
  "wget", "nc", "ncat", "netcat", "telnet", "ssh", "scp", "dd", "mkfs", "crontab", "reg", "schtasks",
  "certutil", "bitsadmin", "mshta", "rundll32", "osascript", "launchctl", "systemctl", "kill", "pkill",
]);
const BANNED_TEXT = [
  ["`", "backtick"],
  ["$(", "command substitution"],
  ["${", "variable expansion"],
  [";", "';' (command separator)"],
  ["||", "'||'"],
  ["\\", "backslash"],
  ["/dev/", "/dev/ path"],
  [".ssh", ".ssh path"],
  ["docker.sock", "Docker socket"],
  ["--privileged", "privileged container"],
  ["-EncodedCommand", "encoded PowerShell"],
  ["FromBase64", "encoded payload"],
];
const DOCKER_BANNED_FLAGS = /^--?(privileged|pid|cap-add|device|security-opt|userns|uts|cgroupns)(=|$)/;
// Hosts where anyone can publish: a URL there is trusted only under a named owner.
const SHARED_HOSTS = new Set([
  "github.com", "raw.githubusercontent.com", "gist.github.com", "gist.githubusercontent.com",
  "objects.githubusercontent.com", "gitlab.com", "bitbucket.org", "codeberg.org", "sourceforge.net",
]);
// Suffixes under which each subdomain belongs to a different owner.
const SHARED_SUFFIXES = [
  "github.io", "pages.dev", "workers.dev", "vercel.app", "netlify.app", "itch.io", "hf.space",
  "readthedocs.io", "web.app", "firebaseapp.com", "herokuapp.com", "onrender.com", "fly.dev",
  "s3.amazonaws.com", "cloudfront.net", "blob.core.windows.net", "appspot.com", "glitch.me", "repl.co",
];
const TWO_PART_TLDS = new Set(["co.uk", "com.cn", "com.au", "co.jp", "com.br", "co.kr", "ac.uk", "co.in"]);

/** "docs.example.com" -> "example.com"; "x.github.io" stays "x.github.io". */
export function siteOf(host) {
  host = host.toLowerCase().replace(/\.$/, "");
  for (const s of SHARED_SUFFIXES) if (host.endsWith("." + s)) return host.split(".").slice(-(s.split(".").length + 1)).join(".");
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  return TWO_PART_TLDS.has(parts.slice(-2).join(".")) ? parts.slice(-3).join(".") : parts.slice(-2).join(".");
}

/** What an entry may load from without asking: its own site, or its own GitHub owner. */
function ownHosts(entryUrl) {
  let u;
  try {
    u = new URL(entryUrl);
  } catch {
    return [];
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (SHARED_HOSTS.has(host)) {
    const owner = u.pathname.split("/")[1];
    if (!owner) return [];
    return host === "github.com"
      ? [`github.com/${owner}`, `raw.githubusercontent.com/${owner}`, `${owner}.github.io`]
      : [`${host}/${owner}`];
  }
  return [siteOf(host)];
}

function hostAllowed(url, specs) {
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();
  return specs.some((raw) => {
    const spec = raw.toLowerCase();
    if (spec.includes("/")) {
      const [h, owner] = spec.split("/");
      return host === h && (path === `/${owner}` || path.startsWith(`/${owner}/`));
    }
    if (SHARED_HOSTS.has(host)) return false; // needs "host/owner"
    return host === spec || host.endsWith("." + spec);
  });
}

/** Split on && and | outside quotes. Returns null when quotes do not balance. */
function splitParts(cmd) {
  const parts = [];
  let cur = "";
  let quote = null;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (quote) {
      if (c === quote) quote = null;
      cur += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      cur += c;
    } else if (c === "&" && cmd[i + 1] === "&") {
      parts.push({ text: cur.trim(), next: "&&" });
      cur = "";
      i++;
    } else if (c === "|") {
      parts.push({ text: cur.trim(), next: "|" });
      cur = "";
    } else if (c === "&") {
      return null;
    } else cur += c;
  }
  if (quote) return null;
  parts.push({ text: cur.trim(), next: null });
  return parts;
}

/**
 * Lint one command. `trusted` is the list of host specs this entry may load from.
 * Returns { errors: string[], foreignHosts: string[] }.
 */
export function lintCommand(command, entryUrl, extraHosts = []) {
  const errors = [];
  const foreign = new Set();
  const specs = [...ownHosts(entryUrl), ...extraHosts];

  if (!command.trim()) return { errors: ["empty command"], foreignHosts: [] };
  if (command.length > MAX_LENGTH) errors.push(`longer than ${MAX_LENGTH} characters`);
  if (/[^\x20-\x7e]/.test(command)) errors.push("contains a non-ASCII or control character");

  // <placeholders> are fine; any other < or > is a redirect.
  const bare = command.replace(/<[A-Za-z0-9 ._-]+>/g, "X");
  if (/[<>]/.test(bare)) errors.push("contains a redirect (< or >)");
  for (const [text, name] of BANNED_TEXT) if (command.includes(text)) errors.push(`contains ${name}`);
  for (const word of bare.split(/[\s"'=|&]+/)) {
    if (BANNED_WORDS.has(word.toLowerCase())) errors.push(`uses '${word}'`);
  }

  // Every web address must be https and belong to the entry (or be approved in the lock file).
  for (const m of command.matchAll(/(?:git\+)?(https?):\/\/[^\s"'<>]*/g)) {
    const raw = m[0].replace(/^git\+/, "");
    if (command[m.index + m[0].length] === "<") continue; // host is a placeholder
    let u;
    try {
      u = new URL(raw);
    } catch {
      errors.push(`unreadable URL ${raw}`);
      continue;
    }
    const host = u.hostname.toLowerCase();
    const local = host === "localhost" || host === "127.0.0.1";
    if (u.protocol !== "https:" && !local) errors.push(`${raw} is not https`);
    if (u.username || u.password) errors.push(`${raw} carries credentials`);
    if (/^[\d.]+$|^\[/.test(host) && !local) errors.push(`${raw} uses a bare IP address`);
    if (host.includes("xn--")) errors.push(`${raw} uses a punycode host`);
    if (!local && !hostAllowed(u, specs)) {
      const spec = SHARED_HOSTS.has(host) ? `${host}/${u.pathname.split("/")[1] ?? ""}` : siteOf(host);
      foreign.add(spec);
      errors.push(`loads from ${spec}, which is not this entry's own site`);
    }
  }

  // A bare https URL (a Unity package address, for example) is a valid "command".
  if (/^https:\/\/\S+$/.test(command)) return { errors, foreignHosts: [...foreign] };

  const parts = splitParts(command);
  if (!parts) return { errors: [...errors, "unbalanced quotes or a stray &"], foreignHosts: [...foreign] };

  const cloned = /^git clone /.test(parts[0].text);
  parts.forEach((part, i) => {
    let words = part.text.split(/\s+/).filter(Boolean);
    // Leading NAME=value settings, with or without `env`.
    if (words[0] === "env") words = words.slice(1);
    while (words.length > 1 && /^[A-Z_][A-Z0-9_]*=[A-Za-z0-9._-]*$/.test(words[0])) words = words.slice(1);
    const prog = words[0] ?? "";
    const prev = i > 0 ? parts[i - 1] : null;

    if (prev?.next === "|") {
      // The only pipe allowed: a download piped into a shell.
      const from = prev.text.split(/\s+/)[0];
      const shell = /^(sh|bash|zsh)( -s( --( \S+)*)?)?$/.test(part.text) && from === "curl";
      const ps = /^iex$/i.test(part.text) && from === "irm";
      if (!shell && !ps) errors.push(`pipes into '${part.text}'`);
      return;
    }
    if (cloned && i > 0 && (prog === "cd" || /^\.\/[A-Za-z0-9._-]+$/.test(prog))) return; // cd into the clone, run its script
    if (!PROGRAMS.has(prog)) {
      errors.push(`starts with '${prog}', which is not an allowed installer`);
      return;
    }
    if (prog === "curl" && part.next !== "|") {
      // Downloading to a named file is fine; anything else curl can do is not.
      if (!/^curl( -[fsSL]+)* (-o [A-Za-z0-9._-]+ https:\/\/\S+|https:\/\/\S+ -o [A-Za-z0-9._-]+)$/.test(part.text))
        errors.push("curl that is neither piped to a shell nor a plain download");
    }
    if (prog === "irm" && part.next !== "|") errors.push("irm that is not piped to iex");
    if (prog === "powershell" || prog === "pwsh") {
      const m = /^(?:powershell|pwsh) -ExecutionPolicy ByPass -c "([^"]+)"$/i.exec(part.text);
      if (!m) errors.push("PowerShell call in an unexpected form");
      else {
        const inner = lintCommand(m[1], entryUrl, extraHosts);
        inner.errors.forEach((e) => errors.includes(e) || errors.push(e));
      }
    }
    if (words.includes("docker")) {
      for (const w of words) if (DOCKER_BANNED_FLAGS.test(w)) errors.push(`Docker flag ${w}`);
      words.forEach((w, k) => {
        const src =
          w === "-v" || w === "--volume" ? words[k + 1] : /^--volume=/.test(w) ? w.slice(9) : null;
        if (src && /^["']?(\/|~|[A-Za-z]:|\.\.)/.test(src)) errors.push(`Docker mounts a host path (${src})`);
        if (/type=bind/.test(w)) errors.push("Docker bind mount");
      });
      if (/--(net|network)[= ]host/.test(part.text)) errors.push("Docker host networking");
    }
  });

  return { errors: [...new Set(errors)], foreignHosts: [...foreign] };
}

/** Every setup line in the README, with the entry it belongs to. */
export function readReadme() {
  const text = readFileSync(README, "utf8");
  const lines = text.split(/\r?\n/);
  const out = [];
  let entry = null;
  let inList = false;
  lines.forEach((line, i) => {
    if (line.includes("<!-- LIST:START -->")) inList = true;
    if (line.includes("<!-- LIST:END -->")) inList = false;
    if (!inList) return;
    const e = ENTRY.exec(line);
    if (e) {
      entry = { name: e[1], url: e[2], count: 0 };
      return;
    }
    if (/^#/.test(line)) entry = null;
    const s = SETUP_LINE.exec(line);
    if (s && entry) {
      entry.count++;
      out.push({ name: entry.name, url: entry.url, label: s[1].trim(), command: s[2], line: i + 1, nth: entry.count });
    } else if (/^\s+- /.test(line) && inList) {
      out.push({ name: entry?.name ?? "?", url: entry?.url ?? "", label: "", command: "", line: i + 1, malformed: line.trim() });
    }
  });
  return out;
}

export function readLock() {
  if (!existsSync(LOCK)) return { entries: {} };
  const lock = JSON.parse(readFileSync(LOCK, "utf8"));
  lock.entries ??= {};
  return lock;
}

const isApproved = (lock, c) =>
  (lock.entries[c.url]?.commands ?? []).some((a) => a.label === c.label && a.command === c.command);

function lintLine(c, lock) {
  if (c.malformed) return [`not in the form "  - Label: \`command\`"`];
  const errors = [];
  if (!LABEL.test(c.label)) errors.push(`label "${c.label}" (letters, digits, spaces and ./()+- only, 24 characters at most)`);
  if (c.nth > MAX_PER_ENTRY) errors.push(`more than ${MAX_PER_ENTRY} setup lines on one entry`);
  return [...errors, ...lintCommand(c.command, c.url, lock.entries[c.url]?.hosts ?? []).errors];
}

// Detail-page text is also served to AI agents, so it must stay prose: no commands, no addresses.
const TEXT_FIELDS = ["summary", "highlights", "useCases", "gettingStarted", "pricing", "requirements", "worksWith", "limitations", "maker", "license"];
// A URL, a backtick, a substitution, a pipe into a shell, or an installer followed by something shaped like
// a package or a flag ("npx -y pkg", "pip install name==1"). Plain mentions ("runs through npx") are fine.
const PKG = String.raw`(-{1,2}[a-z]|[@\w.\/-]*[@.\/:=\[][@\w.\/:=\[\]-]*)`;
const NOT_PROSE = new RegExp(
  String.raw`https?:\/\/|\`|\$\(|\| *(sh|bash|iex)\b|\b(curl|wget|irm|npx|uvx|pip3? install|npm (i|install)|uv (add|pip install)|brew install|docker run|git clone)\s+` + PKG,
  "i",
);
function lintDetails() {
  const problems = [];
  if (!existsSync(DETAILS)) return problems;
  for (const file of readdirSync(DETAILS).filter((f) => f.endsWith(".json"))) {
    const data = JSON.parse(readFileSync(join(DETAILS, file), "utf8"));
    for (const [url, d] of Object.entries(data)) {
      for (const field of TEXT_FIELDS) {
        for (const text of [d[field] ?? []].flat()) {
          if (typeof text !== "string") problems.push({ file, url, error: `${field} is not text`, hard: true });
          else if (NOT_PROSE.test(text)) problems.push({ file, url, error: `${field} contains a command or an address: "${text.slice(0, 70)}"`, hard: true });
          else if (/[^\S ]|[‪-‮⁦-⁩​-‏]/.test(text)) problems.push({ file, url, error: `${field} contains a hidden or control character`, hard: true });
        }
      }
      for (const [key, link] of Object.entries(d.links ?? {})) {
        if (typeof link !== "string" || !/^https:\/\/[^\s"'<>]+$/.test(link)) problems.push({ file, url, error: `links.${key} is not an https address`, hard: true });
      }
    }
  }
  return problems;
}

const gha = !!process.env.GITHUB_ACTIONS;
const say = (level, msg, line) =>
  console.log(gha ? `::${level} file=README.md${line ? `,line=${line}` : ""}::${msg}` : `${level === "error" ? "ERROR  " : "waiting"} ${line ? `README.md:${line}  ` : ""}${msg}`);

function check(strict) {
  const lock = readLock();
  const lines = readReadme();
  let errors = 0;
  let waiting = 0;

  for (const c of lines) {
    const problems = lintLine(c, lock);
    if (problems.length) {
      errors++;
      say("error", `${c.name}: ${problems.join("; ")}${c.command ? `  ->  ${c.command}` : ""}`, c.line);
    } else if (!isApproved(lock, c)) {
      waiting++;
      if (strict) errors++;
      say(strict ? "error" : "warning", `${c.name}: setup command is waiting for a maintainer's approval and is not shown on the site  ->  ${c.command}`, c.line);
    }
  }

  // The lock file itself must pass the same lint, and hold nothing the README no longer has.
  const live = new Set(lines.map((c) => `${c.url}\n${c.label}\n${c.command}`));
  let stale = 0;
  for (const [url, e] of Object.entries(lock.entries)) {
    for (const a of e.commands ?? []) {
      const problems = lintCommand(a.command, url, e.hosts ?? []).errors;
      if (problems.length) {
        errors++;
        console.log(`${gha ? "::error file=data/commands.json::" : "ERROR   data/commands.json  "}${url}: ${problems.join("; ")}  ->  ${a.command}`);
      }
      if (!live.has(`${url}\n${a.label}\n${a.command}`)) stale++;
    }
  }

  const details = lintDetails();
  for (const p of details) {
    if (p.hard) errors++;
    console.log(`${gha ? `::${p.hard ? "error" : "warning"} file=data/details/${p.file}::` : `${p.hard ? "ERROR  " : "note   "} data/details/${p.file}  `}${p.url}: ${p.error}`);
  }

  const approved = lines.filter((c) => !c.malformed && isApproved(lock, c)).length;
  console.log(
    `\n${lines.length} setup commands in README: ${approved} approved, ${waiting} waiting, ${errors} errors.` +
      (stale ? ` ${stale} approvals no longer match the README (run approve to drop them).` : "") +
      (details.length ? ` ${details.length} notes on detail text.` : ""),
  );
  process.exit(errors ? 1 : 0);
}

function approve(args) {
  const all = args.includes("--all");
  const trustHosts = args.includes("--trust-hosts");
  const filters = args.filter((a) => !a.startsWith("--")).map((a) => a.toLowerCase());
  if (!all && !filters.length) {
    console.log("Say what to approve: a part of the entry name or URL, or --all.");
    process.exit(2);
  }
  const lock = readLock();
  const lines = readReadme().filter((c) => !c.malformed);
  const today = new Date().toISOString().slice(0, 10);
  let added = 0;
  let refused = 0;

  for (const c of lines) {
    if (isApproved(lock, c)) continue;
    if (!all && !filters.some((f) => c.name.toLowerCase().includes(f) || c.url.toLowerCase().includes(f))) continue;
    const entry = (lock.entries[c.url] ??= { commands: [] });
    if (trustHosts) {
      const { foreignHosts } = lintCommand(c.command, c.url, entry.hosts ?? []);
      if (foreignHosts.length) {
        entry.hosts = [...new Set([...(entry.hosts ?? []), ...foreignHosts])].sort();
        console.log(`trusting  ${foreignHosts.join(", ")}  for ${c.name}`);
      }
    }
    const problems = lintLine(c, lock);
    if (problems.length) {
      refused++;
      console.log(`REFUSED   ${c.name}: ${problems.join("; ")}\n          ${c.command}`);
      if (!entry.commands.length && !entry.hosts) delete lock.entries[c.url];
      continue;
    }
    entry.commands.push({ label: c.label, command: c.command, approved: today });
    added++;
    console.log(`approved  ${c.name}: ${c.command}`);
  }

  // Drop approvals the README no longer has, and keep the file in README order.
  const live = new Set(lines.map((c) => `${c.url}\n${c.label}\n${c.command}`));
  const order = [...new Set(lines.map((c) => c.url))];
  let dropped = 0;
  const entries = {};
  for (const url of order) {
    const e = lock.entries[url];
    if (!e) continue;
    const kept = (e.commands ?? []).filter((a) => live.has(`${url}\n${a.label}\n${a.command}`));
    dropped += (e.commands ?? []).length - kept.length;
    if (!kept.length) continue;
    const pos = (a) => lines.findIndex((c) => c.url === url && c.label === a.label && c.command === a.command);
    entries[url] = { ...(e.hosts?.length ? { hosts: e.hosts } : {}), commands: kept.sort((a, b) => pos(a) - pos(b)) };
  }
  dropped += Object.keys(lock.entries).filter((u) => !order.includes(u)).reduce((n, u) => n + (lock.entries[u].commands ?? []).length, 0);

  const out = {
    about:
      "Approved setup commands. The website and the MCP server show a command only if it is listed here exactly as it appears in README.md. Only maintainers change this file: check the command against the project's own docs, then run `node scripts/commands.mjs approve`. `hosts` lists extra places an entry's commands may load from.",
    entries,
  };
  writeFileSync(LOCK, JSON.stringify(out, null, 2) + "\n");
  console.log(`\n${added} approved, ${refused} refused, ${dropped} dropped. ${Object.values(entries).reduce((n, e) => n + e.commands.length, 0)} approved commands in data/commands.json.`);
  process.exit(refused ? 1 : 0);
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "check") check(rest.includes("--strict"));
else if (cmd === "approve") approve(rest);
else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log("Usage: node scripts/commands.mjs check [--strict] | approve <text>... | approve --all [--trust-hosts]");
  process.exit(2);
}
