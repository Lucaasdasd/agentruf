#!/usr/bin/env node
// agentruf-mcp: a local stdio MCP server that forwards to the hosted agentruf server.
//
// MCP clients that only speak stdio start this program. It signs in once in the browser
// (OAuth 2.1 with PKCE, the same sign-in Claude and ChatGPT use) or uses AGENTRUF_API_KEY,
// then passes every JSON-RPC message to https://api.agentruf.de/mcp and the answers back.
// No dependencies; Node.js 18 or newer.

import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { homedir, platform } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const VERSION = "1.0.0";
const MCP_URL = (process.env.AGENTRUF_URL || "https://api.agentruf.de/mcp").trim();
const API_KEY = (process.env.AGENTRUF_API_KEY || "").trim();
const LOGIN_TIMEOUT_MS = 10 * 60 * 1000;

const log = (text) => process.stderr.write(`[agentruf-mcp] ${text}\n`);

// ---------------------------------------------------------------- stored credentials

function configDir() {
  if (process.env.AGENTRUF_CONFIG_DIR) return process.env.AGENTRUF_CONFIG_DIR;
  if (platform() === "win32") {
    return join(process.env.APPDATA || join(homedir(), "AppData", "Roaming"), "agentruf");
  }
  return join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "agentruf");
}

const credentialsFile = () => join(configDir(), "credentials.json");

async function readAll() {
  try {
    return JSON.parse(await readFile(credentialsFile(), "utf8"));
  } catch {
    return {};
  }
}

async function loadCredentials() {
  return (await readAll())[MCP_URL] || null;
}

async function saveCredentials(credentials) {
  const all = await readAll();
  if (credentials) all[MCP_URL] = credentials;
  else delete all[MCP_URL];
  await mkdir(configDir(), { recursive: true, mode: 0o700 });
  if (Object.keys(all).length === 0) {
    await rm(credentialsFile(), { force: true });
    return;
  }
  await writeFile(credentialsFile(), JSON.stringify(all, null, 2) + "\n", { mode: 0o600 });
  await chmod(credentialsFile(), 0o600).catch(() => {});
}

// ---------------------------------------------------------------- OAuth sign-in

async function fetchJson(url, init) {
  const response = await fetch(url, init);
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    // not JSON; handled below
  }
  return { response, data, text };
}

async function authorizationServer() {
  const resource = new URL(MCP_URL);
  let issuer = resource.origin;
  try {
    const { response, data } = await fetchJson(
      `${resource.origin}/.well-known/oauth-protected-resource${resource.pathname.replace(/\/$/, "")}`,
    );
    if (response.ok && data?.authorization_servers?.[0]) issuer = data.authorization_servers[0];
  } catch {
    // fall back to the server's own origin
  }
  const base = new URL(issuer);
  const path = base.pathname === "/" ? "" : base.pathname.replace(/\/$/, "");
  const { response, data } = await fetchJson(`${base.origin}/.well-known/oauth-authorization-server${path}`);
  if (!response.ok || !data?.authorization_endpoint || !data?.token_endpoint) {
    throw new Error(`No OAuth metadata found for ${issuer} (HTTP ${response.status}).`);
  }
  return data;
}

async function tokenRequest(endpoint, params) {
  const { response, data, text } = await fetchJson(endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(params),
  });
  if (!response.ok || !data?.access_token) {
    const reason = data?.error_description || data?.error || text.slice(0, 200);
    throw new Error(`Token request failed (HTTP ${response.status}): ${reason}`);
  }
  return data;
}

function openBrowser(url) {
  if (process.env.AGENTRUF_NO_BROWSER) return;
  const [command, args] =
    platform() === "darwin"
      ? ["open", [url]]
      : platform() === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
        : ["xdg-open", [url]];
  try {
    const child = spawn(command, args, { stdio: "ignore", detached: true, windowsHide: true });
    child.on("error", () => {});
    child.unref();
  } catch {
    // the URL is printed as well
  }
}

function callbackPage(ok, error) {
  const title = ok ? "agentruf is connected" : "Sign-in failed";
  const text = ok
    ? "You can close this window and go back to your AI client. / Du kannst dieses Fenster schließen."
    : `The sign-in did not work (${String(error || "unknown error").replace(/[<>&"]/g, "")}). Please try again.`;
  return `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font:16px system-ui;max-width:32em;margin:15vh auto;padding:0 1em"><h1>${title}</h1><p>${text}</p></body>`;
}

async function login() {
  const meta = await authorizationServer();
  if (!meta.registration_endpoint) throw new Error("The server does not offer client registration.");
  const state = randomBytes(16).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  let resolveCode;
  let rejectCode;
  const codeReceived = new Promise((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });
  codeReceived.catch(() => {});

  const server = createServer((request, response) => {
    const url = new URL(request.url || "/", "http://127.0.0.1");
    if (url.pathname !== "/callback") {
      response.writeHead(404).end();
      return;
    }
    const error = url.searchParams.get("error");
    const code = url.searchParams.get("code");
    const ok = !error && code && url.searchParams.get("state") === state;
    response.writeHead(ok ? 200 : 400, { "content-type": "text/html; charset=utf-8" });
    response.end(callbackPage(ok, error || "state mismatch"));
    if (ok) resolveCode(code);
    else rejectCode(new Error(`Sign-in failed: ${error || "state mismatch"} ${url.searchParams.get("error_description") || ""}`.trim()));
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const redirectUri = `http://127.0.0.1:${server.address().port}/callback`;
  let timer;
  try {
    const registration = await fetchJson(meta.registration_endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: "agentruf-mcp",
        redirect_uris: [redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        software_id: "agentruf-mcp",
        software_version: VERSION,
      }),
    });
    const clientId = registration.data?.client_id;
    if (!registration.response.ok || !clientId) {
      throw new Error(`Client registration failed (HTTP ${registration.response.status}).`);
    }
    const authorize = new URL(meta.authorization_endpoint);
    authorize.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: redirectUri,
      code_challenge: challenge,
      code_challenge_method: "S256",
      state,
      scope: (meta.scopes_supported || []).join(" ") || "agentruf",
      resource: MCP_URL,
    }).toString();
    log("Sign in to agentruf in your browser (email address, then a 6-digit code):");
    log(authorize.toString());
    openBrowser(authorize.toString());

    timer = setTimeout(() => rejectCode(new Error("Sign-in timed out after 10 minutes.")), LOGIN_TIMEOUT_MS);
    const code = await codeReceived;
    const tokens = await tokenRequest(meta.token_endpoint, {
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: verifier,
    });
    const credentials = {
      client_id: clientId,
      token_endpoint: meta.token_endpoint,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      saved_at: new Date().toISOString(),
    };
    await saveCredentials(credentials);
    log(`Signed in. Credentials saved in ${credentialsFile()}`);
    return credentials;
  } finally {
    clearTimeout(timer);
    server.close();
  }
}

async function refresh(credentials) {
  if (!credentials?.refresh_token || !credentials.token_endpoint) return null;
  try {
    const tokens = await tokenRequest(credentials.token_endpoint, {
      grant_type: "refresh_token",
      refresh_token: credentials.refresh_token,
      client_id: credentials.client_id,
    });
    const next = {
      ...credentials,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || credentials.refresh_token,
      saved_at: new Date().toISOString(),
    };
    await saveCredentials(next);
    return next;
  } catch (error) {
    log(`Could not renew the sign-in: ${error.message}`);
    return null;
  }
}

// ---------------------------------------------------------------- access token for requests

let accessToken = null;
let renewing = null;

async function currentToken() {
  if (API_KEY) return API_KEY;
  if (accessToken) return accessToken;
  const stored = await loadCredentials();
  if (stored?.access_token) return (accessToken = stored.access_token);
  return renewToken(null);
}

async function renewToken(rejected) {
  if (API_KEY) {
    throw new Error("agentruf rejected the API key in AGENTRUF_API_KEY. Check it, or remove it to sign in with your email address.");
  }
  if (!renewing) {
    renewing = (async () => {
      let stored = await loadCredentials();
      if (stored?.access_token && stored.access_token !== rejected) return (accessToken = stored.access_token);
      stored = stored && rejected ? await refresh(stored) : null;
      if (!stored) stored = await login();
      return (accessToken = stored.access_token);
    })().finally(() => {
      renewing = null;
    });
  }
  return renewing;
}

// ---------------------------------------------------------------- the bridge

let sessionId = null;
let protocolVersion = null;

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

function requestIds(message) {
  const list = Array.isArray(message) ? message : [message];
  return list.filter((m) => m && typeof m === "object" && m.method && m.id !== undefined && m.id !== null).map((m) => m.id);
}

function fail(ids, text) {
  for (const id of ids) send({ jsonrpc: "2.0", id, error: { code: -32000, message: text } });
}

async function post(message) {
  for (let attempt = 0; ; attempt++) {
    const token = await currentToken();
    const headers = {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${token}`,
      "user-agent": `agentruf-mcp/${VERSION}`,
    };
    if (sessionId) headers["mcp-session-id"] = sessionId;
    if (protocolVersion) headers["mcp-protocol-version"] = protocolVersion;
    const response = await fetch(MCP_URL, { method: "POST", headers, body: JSON.stringify(message) });
    if (response.status === 401 && attempt === 0) {
      await response.body?.cancel();
      accessToken = null;
      await renewToken(token);
      continue;
    }
    return response;
  }
}

async function readEventStream(response, emit) {
  const decoder = new TextDecoder();
  let buffer = "";
  let data = [];
  const flush = () => {
    if (data.length) emit(JSON.parse(data.join("\n")));
    data = [];
  };
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let index;
    while ((index = buffer.search(/\r?\n/)) >= 0) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + (buffer[index] === "\r" ? 2 : 1));
      if (line === "") flush();
      else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    }
  }
  flush();
}

async function forward(line) {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  const ids = requestIds(message);
  const emit = (answer) => {
    if (!Array.isArray(message) && message.method === "initialize" && answer?.result?.protocolVersion) {
      protocolVersion = answer.result.protocolVersion;
    }
    send(answer);
  };
  try {
    const response = await post(message);
    const sid = response.headers.get("mcp-session-id");
    if (sid) sessionId = sid;
    if (response.status === 202 || response.status === 204) {
      await response.body?.cancel();
      return;
    }
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("text/event-stream")) {
      await readEventStream(response, emit);
      return;
    }
    const text = await response.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      // not JSON
    }
    const isJsonRpc = (d) => d && (Array.isArray(d) ? d.every((x) => x?.jsonrpc) : d.jsonrpc);
    if (isJsonRpc(data)) {
      emit(data);
    } else if (response.status === 401) {
      fail(ids, `Not signed in to agentruf. Run \`node "${process.argv[1]}" login\` in a terminal, then restart your MCP client.`);
    } else if (!response.ok) {
      fail(ids, `agentruf answered with HTTP ${response.status}. ${text.slice(0, 300)}`.trim());
    }
  } catch (error) {
    fail(ids, `agentruf-mcp: ${error.message}`);
  }
}

function runBridge() {
  const pending = new Set();
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  input.on("line", (line) => {
    if (!line.trim()) return;
    const task = forward(line).finally(() => pending.delete(task));
    pending.add(task);
  });
  input.on("close", async () => {
    await Promise.allSettled([...pending]);
    process.exit(0);
  });
}

// ---------------------------------------------------------------- command line

const HELP = `agentruf-mcp ${VERSION}: German phone numbers for AI agents (MCP over stdio)

Usage:
  agentruf-mcp           run the MCP server (your MCP client starts this)
  agentruf-mcp login     sign in once in the browser and store the credentials
  agentruf-mcp logout    delete the stored credentials

Environment:
  AGENTRUF_API_KEY       use an API key (ar_live_...) instead of the browser sign-in
  AGENTRUF_URL           server URL (default https://api.agentruf.de/mcp)
  AGENTRUF_CONFIG_DIR    where credentials are stored (default ~/.config/agentruf)
  AGENTRUF_NO_BROWSER    print the sign-in link instead of opening the browser

Docs: https://agentruf.de/anleitung/claude-code-telefon-mcp`;

const command = process.argv[2];
try {
  if (command === "login") {
    if (API_KEY) log("AGENTRUF_API_KEY is set, so no sign-in is needed.");
    else await login();
    process.exit(0);
  } else if (command === "logout") {
    await saveCredentials(null);
    log("Signed out. Stored credentials deleted.");
    process.exit(0);
  } else if (command === "--version" || command === "-v") {
    console.log(VERSION);
  } else if (command === "--help" || command === "-h" || command === "help") {
    console.log(HELP);
  } else if (command) {
    console.error(`Unknown command: ${command}\n\n${HELP}`);
    process.exit(2);
  } else {
    runBridge();
  }
} catch (error) {
  log(error.message);
  process.exit(1);
}
