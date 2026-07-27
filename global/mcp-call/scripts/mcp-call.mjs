#!/usr/bin/env node
// mcp-call — talk to an MCP server on demand, without the harness loading its
// tool schemas into context every session. Speaks MCP JSON-RPC directly.
//
//   mcp-call <server> --list                    # dump tools/list (schemas on demand)
//   mcp-call <server> <tool> '<json-args>'      # call a tool
//   mcp-call <server> --persist                 # start a long-lived background server
//   mcp-call <server> --stop                    # stop the background server
//   mcp-call --servers                          # list known servers
//
// stdio servers: spawned per-call by default; with a running --persist daemon,
// calls route to it so state (e.g. a playwright browser) survives between calls.
// http servers: each call is a fresh streamable-http request (stateless anyway).
//
// ponytail: hand-rolled JSON-RPC over stdio/http — no MCP SDK dep. ~250 lines
// beats pulling @modelcontextprotocol/sdk for list+call. Add the SDK if we need
// notifications/sampling/resources; tools-only doesn't warrant it.

import { spawn } from "node:child_process";
import net from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

// --- keychain OAuth reuse --------------------------------------------------
// The Claude Code app already did cloudflare's OAuth; its tokens live in the
// macOS keychain under "Claude Code-credentials" -> mcpOAuth[authKey]. We reuse
// them (Bearer) and refresh via the stored refresh_token when they expire —
// no OAuth flow reimplemented here. macOS-only (uses `security`).
const KEYCHAIN_SERVICE = "Claude Code-credentials";

function readKeychainCreds() {
  try {
    const raw = execFileSync("security", ["find-generic-password", "-s", KEYCHAIN_SERVICE, "-w"], { encoding: "utf8" });
    return JSON.parse(raw);
  } catch { return null; }
}
function writeKeychainCreds(creds) {
  // -U updates the existing item in place.
  execFileSync("security", ["add-generic-password", "-U", "-s", KEYCHAIN_SERVICE, "-a", os.userInfo().username, "-w", JSON.stringify(creds)]);
}
function getOAuth(authKey) {
  const creds = readKeychainCreds();
  return creds?.mcpOAuth?.[authKey] ? { creds, entry: creds.mcpOAuth[authKey] } : null;
}
async function refreshOAuth(authKey) {
  const got = getOAuth(authKey);
  if (!got?.entry?.refreshToken) throw new Error("no refresh token in keychain — reconnect via the Claude Code app once");
  const { creds, entry } = got;
  // OAuth token endpoint is same origin as the MCP server for cloudflare.
  const tokenUrl = new URL("/token", entry.serverUrl).href;
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: entry.refreshToken, client_id: entry.clientId });
  const res = await fetch(tokenUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });
  if (!res.ok) throw new Error(`token refresh failed (${res.status}) — reconnect via the Claude Code app`);
  const t = await res.json();
  entry.accessToken = t.access_token;
  if (t.refresh_token) entry.refreshToken = t.refresh_token;
  if (t.expires_in) entry.expiresAt = Date.now() + t.expires_in * 1000;
  writeKeychainCreds(creds);
  return entry.accessToken;
}

// --- server registry (external, gitignored) --------------------------------
// This script is committed to a PUBLIC repo — it holds NO server definitions or
// auth keys. Your servers live in a local, per-machine config outside the repo:
//   $MCP_CALL_CONFIG  or  ~/.config/mcp-call/servers.json
// Populate it with `mcp-call setup <server>` (see runSetup). Shape:
//   { "cloudflare": { "transport":"http", "url":"...", "authKey":"cloudflare-api|<hash>" },
//     "railway":    { "transport":"stdio","command":"railway","args":["mcp"] } }
const CONFIG_PATH = process.env.MCP_CALL_CONFIG
  || path.join(os.homedir(), ".config", "mcp-call", "servers.json");

function loadServers() {
  if (!fs.existsSync(CONFIG_PATH)) return {};
  try { return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8")); }
  catch (e) { die(`bad config ${CONFIG_PATH}: ${e.message}`); }
}
function saveServers(servers) {
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(servers, null, 2) + "\n");
}
const SERVERS = loadServers();

const SOCK_DIR = path.join(os.tmpdir(), "mcp-call-sock");
const PROTOCOL_VERSION = "2025-06-18";
const CLIENT_INFO = { name: "mcp-call", version: "1.0.0" };

// --- tiny arg parse --------------------------------------------------------
const [, , server, tool, argsJson] = process.argv;

function die(msg, code = 1) { console.error(msg); process.exit(code); }

if (server === "--servers" || !server) {
  const names = Object.keys(SERVERS);
  console.log(names.length ? "Known servers:" : `No servers configured. Config: ${CONFIG_PATH}`);
  for (const [k, v] of Object.entries(SERVERS)) console.log(`  ${k}  (${v.transport}${v.authKey ? ", keychain-auth" : ""})`);
  console.log("\nUsage:\n  mcp-call <server> --list\n  mcp-call <server> <tool> '<json>'\n  mcp-call <server> --persist | --stop\n  mcp-call setup <server> [--stdio cmd args… | --http url]   # register a server");
  process.exit(0);
}

// --- setup: register a server into the local gitignored config -------------
// Auto-discovers the keychain OAuth key for http servers by matching the MCP's
// serverUrl (from Claude Code-credentials -> mcpOAuth) against the given url.
if (server === "setup") {
  runSetup(process.argv.slice(3));
  process.exit(0);
}

function runSetup(a) {
  const name = a[0];
  if (!name || name.startsWith("--")) die("usage: mcp-call setup <server> [--stdio cmd args…|--http url]");
  const servers = loadServers();
  const i = a.indexOf("--stdio");
  const j = a.indexOf("--http");
  let entry;
  if (i >= 0) {
    const [cmd, ...args] = a.slice(i + 1);
    if (!cmd) die("--stdio needs a command, e.g. --stdio railway mcp");
    entry = { transport: "stdio", command: cmd, args };
  } else if (j >= 0) {
    const url = a[j + 1];
    if (!url) die("--http needs a url");
    entry = { transport: "http", url };
    const key = discoverAuthKey(url);
    if (key) { entry.authKey = key; console.log(`  found keychain OAuth key: ${key}`); }
    else console.log(`  no keychain token matched ${url} — connect it once via the Claude Code app, then re-run setup`);
  } else {
    die(`usage: mcp-call setup ${name} --stdio <cmd> <args…>   OR   --http <url>`);
  }
  servers[name] = entry;
  saveServers(servers);
  console.log(`✅ saved '${name}' to ${CONFIG_PATH}`);
}

// scan keychain mcpOAuth for an entry whose serverUrl matches `url`; return its key.
// The keychain can hold several entries per URL (e.g. an empty plugin-registered
// shell plus the real authed one) — prefer one that actually carries tokens.
function discoverAuthKey(url) {
  const creds = readKeychainCreds();
  if (!creds?.mcpOAuth) return null;
  const want = url.replace(/\/+$/, "");
  const matches = Object.entries(creds.mcpOAuth)
    .filter(([, v]) => (v.serverUrl || "").replace(/\/+$/, "") === want);
  const withToken = matches.find(([, v]) => v.accessToken || v.refreshToken);
  return (withToken || matches[0])?.[0] || null;
}

const cfg = SERVERS[server];
if (!cfg) die(`unknown server: ${server}. Known: ${Object.keys(SERVERS).join(", ") || "(none — run: mcp-call setup <server>)"}`);

// ==========================================================================
// stdio transport — line-delimited JSON-RPC over a child process
// ==========================================================================
class StdioSession {
  constructor(cmd, args) { this.cmd = cmd; this.args = args; this.buf = ""; this.pending = new Map(); this.nextId = 1; }

  start() {
    this.child = spawn(this.cmd, this.args, { stdio: ["pipe", "pipe", "inherit"] });
    this.child.on("error", (e) => die(`spawn failed for ${this.cmd}: ${e.message}`));
    this.child.stdout.on("data", (d) => this._onData(d));
    this.child.on("exit", (c) => {
      for (const { reject } of this.pending.values()) reject(new Error(`server exited (code ${c})`));
      this.pending.clear();
    });
  }
  _onData(d) {
    this.buf += d.toString();
    let nl;
    while ((nl = this.buf.indexOf("\n")) >= 0) {
      const line = this.buf.slice(0, nl).trim();
      this.buf = this.buf.slice(nl + 1);
      if (!line) continue;
      let msg; try { msg = JSON.parse(line); } catch { continue; }
      if (msg.id != null && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    }
  }
  request(method, params) {
    const id = this.nextId++;
    this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  notify(method, params) {
    this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method, params }) + "\n");
  }
  async handshake() {
    await this.request("initialize", {
      protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO,
    });
    this.notify("notifications/initialized", {});
  }
  stop() { this.child?.stdin.end(); this.child?.kill(); }
}

// ==========================================================================
// http transport — streamable-http JSON-RPC (stateless per call)
// ==========================================================================
class HttpSession {
  constructor(url, authKey) { this.url = url; this.authKey = authKey; this.nextId = 1; this.sessionId = null; this.token = null; this.retried = false; }
  _loadToken() {
    if (!this.authKey) return;
    const got = getOAuth(this.authKey);
    if (!got) throw new Error(`no keychain token for ${this.authKey} — connect this MCP once via the Claude Code app`);
    this.token = got.entry.accessToken;
  }
  async _post(method, params, isNotify = false) {
    if (this.authKey && !this.token) this._loadToken();
    const body = isNotify
      ? { jsonrpc: "2.0", method, params }
      : { jsonrpc: "2.0", id: this.nextId++, method, params };
    const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };
    if (this.token) headers.authorization = `Bearer ${this.token}`;
    if (this.sessionId) headers["mcp-session-id"] = this.sessionId;
    const res = await fetch(this.url, { method: "POST", headers, body: JSON.stringify(body) });
    // token expired mid-use → refresh once and retry
    if (res.status === 401 && this.authKey && !this.retried) {
      this.retried = true;
      this.token = await refreshOAuth(this.authKey);
      return this._post(method, params, isNotify);
    }
    const sid = res.headers.get("mcp-session-id");
    if (sid) this.sessionId = sid;
    if (isNotify) return null;
    const ct = res.headers.get("content-type") || "";
    let msg;
    if (ct.includes("text/event-stream")) {
      // parse the single data: line we care about
      const text = await res.text();
      const line = text.split("\n").find((l) => l.startsWith("data:"));
      msg = JSON.parse(line.slice(5).trim());
    } else {
      msg = await res.json();
    }
    if (msg.error) throw new Error(JSON.stringify(msg.error));
    return msg.result;
  }
  request(method, params) { return this._post(method, params, false); }
  async handshake() {
    await this._post("initialize", { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO });
    await this._post("notifications/initialized", {}, true);
  }
  stop() {}
}

// ==========================================================================
// persistent daemon — a stdio server kept alive behind a unix socket so
// browser/session state survives across mcp-call invocations.
// ==========================================================================
function sockPath(name) { return path.join(SOCK_DIR, `${name}.sock`); }

async function startDaemon(name, cfg) {
  if (cfg.transport !== "stdio") die(`--persist only applies to stdio servers (${name} is ${cfg.transport})`);
  fs.mkdirSync(SOCK_DIR, { recursive: true });
  const sp = sockPath(name);
  if (fs.existsSync(sp)) {
    // already running? probe it
    const alive = await probe(sp);
    if (alive) return console.log(`${name} daemon already running at ${sp}`);
    fs.unlinkSync(sp);
  }
  const sess = new StdioSession(cfg.command, cfg.args);
  sess.start();
  await sess.handshake();

  const srv = net.createServer((conn) => {
    let cbuf = "";
    conn.on("data", async (d) => {
      cbuf += d.toString();
      let nl;
      while ((nl = cbuf.indexOf("\n")) >= 0) {
        const line = cbuf.slice(0, nl); cbuf = cbuf.slice(nl + 1);
        if (!line.trim()) continue;
        const { method, params } = JSON.parse(line);
        try {
          const result = await sess.request(method, params);
          conn.write(JSON.stringify({ result }) + "\n");
        } catch (e) {
          conn.write(JSON.stringify({ error: e.message }) + "\n");
        }
      }
    });
  });
  srv.listen(sp, () => console.log(`${name} daemon started (pid ${process.pid}), socket ${sp}`));
  // keep process alive; detached caller backgrounds it
  process.stdin.resume();
}

function probe(sp) {
  return new Promise((resolve) => {
    const c = net.connect(sp);
    c.on("connect", () => { c.end(); resolve(true); });
    c.on("error", () => resolve(false));
  });
}

function daemonRequest(name, method, params) {
  return new Promise((resolve, reject) => {
    const c = net.connect(sockPath(name));
    let rbuf = "";
    c.on("connect", () => c.write(JSON.stringify({ method, params }) + "\n"));
    c.on("data", (d) => {
      rbuf += d.toString();
      const nl = rbuf.indexOf("\n");
      if (nl >= 0) {
        const msg = JSON.parse(rbuf.slice(0, nl));
        c.end();
        msg.error ? reject(new Error(msg.error)) : resolve(msg.result);
      }
    });
    c.on("error", reject);
  });
}

// ==========================================================================
// dispatch
// ==========================================================================
function printResult(r) {
  // MCP tool results wrap content[]; unwrap text for readability, else raw JSON.
  if (r && Array.isArray(r.content)) {
    const texts = r.content.filter((c) => c.type === "text").map((c) => c.text);
    if (texts.length) { console.log(texts.join("\n")); return; }
  }
  console.log(JSON.stringify(r, null, 2));
}

async function main() {
  // daemon lifecycle
  if (tool === "--persist") return startDaemon(server, cfg);
  if (tool === "--stop") {
    const sp = sockPath(server);
    if (!fs.existsSync(sp)) return console.log(`no ${server} daemon running`);
    try { await daemonRequest(server, "shutdown", {}); } catch {}
    // daemon holds the socket; killing is via the backgrounded process. Best effort:
    fs.rmSync(sp, { force: true });
    return console.log(`stopped ${server} daemon (removed ${sp})`);
  }

  const method = tool === "--list" ? "tools/list" : "tools/call";
  const params = tool === "--list"
    ? {}
    : { name: tool, arguments: argsJson ? JSON.parse(argsJson) : {} };

  if (!tool) die(`usage: mcp-call ${server} --list | <tool> '<json>'`);

  // route stdio calls through a live daemon if one exists (state persistence)
  if (cfg.transport === "stdio" && fs.existsSync(sockPath(server)) && await probe(sockPath(server))) {
    const result = await daemonRequest(server, method, params);
    return tool === "--list" ? console.log(JSON.stringify(result, null, 2)) : printResult(result);
  }

  const sess = cfg.transport === "http" ? new HttpSession(cfg.url, cfg.authKey) : new StdioSession(cfg.command, cfg.args);
  if (cfg.transport === "stdio") sess.start();
  await sess.handshake();
  const result = await sess.request(method, params);
  if (tool === "--list") console.log(JSON.stringify(result, null, 2));
  else printResult(result);
  sess.stop();
  process.exit(0);
}

main().catch((e) => die(`error: ${e.message}`));
