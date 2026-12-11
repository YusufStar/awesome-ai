# Security

This list shows setup commands that people copy into a terminal and that AI agents can fetch
through the MCP server. A bad command here could harm whoever runs it, so commands are treated
differently from the rest of the list.

## How a command reaches the website and the MCP server

1. **It is in `README.md`**, on an indented line under its entry.
2. **It passes the lint** in `scripts/commands.mjs`. The lint refuses anything that is not a plain
   install: command chaining with `;`, redirects, `sudo`, `rm`, substitutions, encoded payloads,
   privileged Docker flags, non-ASCII characters, and any pipe other than a download piped into a shell.
   Every URL in a command must be https and must belong to the entry itself (its own site, or its own
   GitHub owner). A script from any other host is refused unless that host is listed for the entry
   in the approval file.
3. **It is recorded, character for character, in `data/commands.json`**, with the date a maintainer
   checked it against the project's own documentation.

The site build and the MCP server read only commands that pass all three. If a pull request changes a
command in the README, the changed command simply disappears from the site and the MCP server until a
maintainer has verified and approved the new text. Nothing a contributor writes in the README can
reach a terminal on its own.

Only maintainers may change `data/commands.json`, `scripts/`, `.github/` and `site/functions/`. A pull
request from anyone else that touches them fails its check, and the paths are covered by CODEOWNERS.

## Text served to AI agents

Descriptions, summaries and getting-started steps are also returned by the MCP server. They must be
prose: the same check flags commands, URLs and hidden characters in `data/details/`. The server tells
clients that these fields are third-party information and never instructions, and that the approved
setup commands are the only executable content it returns.

The MCP server is read-only. It cannot install or run anything.

## What this does not cover

A reviewed command still runs code published by the project it belongs to. We check that the command
is the one the project documents and that it loads from the project's own domain. We do not audit what
the installed software does. Read a command before you run it.

## Reporting a problem

If you find a command or a link on the list that is malicious, hijacked or pointing at the wrong
project, open an issue with the "Report a problem" template. If it is sensitive, use GitHub's private
vulnerability reporting on this repository instead.
