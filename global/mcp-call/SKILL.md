---
name: mcp-call
version: 1.0.0
description: >-
  Call an MCP server's tools on demand without the harness loading its schemas
  into every session's base context. Use when you need a tool from an MCP server
  that is deliberately NOT registered in the active tool list (kept out of config
  to save base context) — e.g. "deploy to railway", "check the railway logs",
  "list my cloudflare workers", "search cloudflare docs", "screenshot the page
  with the playwright mcp", "drive the browser". Speaks MCP JSON-RPC directly via
  a script, so it works in-session with no restart and costs ~0 base tokens until
  invoked. Reuses OAuth tokens the Claude Code app already cached in the macOS
  keychain (no re-login), and keeps a persistent background server so browser
  state survives across calls. SKIP when the server's tools ARE already in your
  tool list (call them directly); for throwaway browser scripts that don't need
  an MCP server (use playwright-one-off-automation); for always-loaded servers.
metadata:
  type: reference
---

# mcp-call

Talk to an unregistered MCP server on demand. Servers you keep OUT of
`~/.claude.json` (so their schemas don't cost base context every session) are
still reachable here — no restart, in-session.

## Config lives OUTSIDE this repo

This skill is public and holds **no** server definitions or auth keys. Your
servers live in a local, gitignored, per-machine file:

    $MCP_CALL_CONFIG   or   ~/.config/mcp-call/servers.json

Register a server with `setup` (one time per machine):

```bash
S=~/.claude/skills/mcp-call/scripts/mcp-call.mjs

# stdio server (a local MCP binary/CLI — auth comes from that tool's own login)
node $S setup railway    --stdio railway mcp
node $S setup playwright --stdio /path/to/playwright-mcp

# http server (remote MCP — reuses the Claude Code app's cached OAuth token,
# auto-discovered from the macOS keychain by matching the URL)
node $S setup cloudflare --http https://mcp.cloudflare.com/mcp
```

If an http server prints "no keychain token matched", connect it once via the
Claude Code app (`claude mcp add …`, complete the browser login), then re-run
`setup` — it will find the token.

## Usage

```bash
node $S --servers                        # list configured servers
node $S <server> --list                  # dump tools + schemas ON DEMAND
node $S <server> <tool> '{"arg":"val"}'  # call a tool with JSON args
```

**Workflow:** the tool names/args aren't in context (that's the point). Run
`--list` FIRST to pull the schemas, read them, then call the tool. `--list` is
the on-demand replacement for always-loaded schemas.

## Persistent server (state across calls)

A plain call spawns a fresh server each time — a browser opened in one call is
gone by the next. To keep one alive:

```bash
node $S playwright --persist &           # start once, background
node $S playwright browser_navigate '{"url":"https://example.com"}'
node $S playwright browser_snapshot '{}' # same browser, same page
node $S playwright --stop
```

Stdio calls auto-route to the daemon when its socket exists. `--persist` is
stdio-only (http servers are stateless anyway).

## How http auth works

`setup --http` records the keychain OAuth **key** (not the token) in your local
config. At call time the script reads the current access token from the keychain
(`Claude Code-credentials` → `mcpOAuth`), sends it as a Bearer header, and on a
401 refreshes it via the stored refresh token and writes the new one back. So
you never re-login unless the refresh token itself dies.

**Platform:** macOS only (uses the `security` keychain CLI) for http/OAuth
servers. Stdio servers work anywhere Node does.

## When NOT to use

- The server's tools are already in your tool list → call them directly.
- One-off browser screenshot/scrape with no MCP needed → `playwright-one-off-automation`.
