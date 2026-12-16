// Tests the bridge against a small fake agentruf server. Run with: npm test
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../index.js", import.meta.url));
const seen = [];
let base;
let server;

before(async () => {
  server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const auth = request.headers.authorization || "";
    seen.push({ path: request.url, auth, version: request.headers["mcp-protocol-version"], body });

    if (request.url === "/oauth/token") {
      const form = new URLSearchParams(body);
      const ok = form.get("grant_type") === "refresh_token" && form.get("refresh_token") === "refresh-1";
      response.writeHead(ok ? 200 : 400, { "content-type": "application/json" });
      response.end(JSON.stringify(ok ? { access_token: "token-new", refresh_token: "refresh-2" } : { error: "invalid_grant" }));
      return;
    }
    if (!["Bearer good-key", "Bearer token-new"].includes(auth)) {
      response.writeHead(401, { "content-type": "application/json" });
      response.end(JSON.stringify({ error: "nicht_angemeldet" }));
      return;
    }
    const message = JSON.parse(body);
    if (!message.id) {
      response.writeHead(202).end();
    } else if (message.method === "initialize") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ jsonrpc: "2.0", id: message.id, result: { protocolVersion: "2025-06-18", capabilities: {} } }));
    } else if (message.method === "tools/list") {
      response.writeHead(200, { "content-type": "text/event-stream" });
      const event = JSON.stringify({ jsonrpc: "2.0", id: message.id, result: { tools: [{ name: "list_numbers" }] } });
      response.write("event: message\r\n");
      response.end(`data: ${event}\r\n\r\n`);
    } else {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "unknown" } }));
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

function run(lines, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BIN], {
      env: { PATH: process.env.PATH, AGENTRUF_URL: `${base}/mcp`, AGENTRUF_NO_BROWSER: "1", ...env },
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) =>
      resolve({ code, err, messages: out.trim() ? out.trim().split("\n").map((l) => JSON.parse(l)) : [] }),
    );
    (async () => {
      for (const line of lines) {
        child.stdin.write(JSON.stringify(line) + "\n");
        await new Promise((r) => setTimeout(r, 150));
      }
      child.stdin.end();
    })();
  });
}

test("forwards JSON and event-stream answers and drops notification acks", async () => {
  seen.length = 0;
  const { code, messages } = await run(
    [
      { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "tools/list" },
    ],
    { AGENTRUF_API_KEY: "good-key" },
  );
  assert.equal(code, 0);
  assert.deepEqual(messages.map((m) => m.id), [1, 2]);
  assert.equal(messages[1].result.tools[0].name, "list_numbers");
  assert.equal(seen.at(-1).version, "2025-06-18", "sends MCP-Protocol-Version after initialize");
  assert.ok(seen.every((s) => s.auth === "Bearer good-key"));
});

test("a rejected API key becomes a JSON-RPC error", async () => {
  const { messages } = await run([{ jsonrpc: "2.0", id: 7, method: "tools/list" }], { AGENTRUF_API_KEY: "wrong" });
  assert.equal(messages.length, 1);
  assert.equal(messages[0].id, 7);
  assert.match(messages[0].error.message, /AGENTRUF_API_KEY/);
});

test("renews a stored sign-in with the refresh token and saves it", async () => {
  const dir = await mkdtemp(join(tmpdir(), "agentruf-mcp-"));
  const file = join(dir, "credentials.json");
  await writeFile(
    file,
    JSON.stringify({
      [`${base}/mcp`]: {
        client_id: "client-1",
        token_endpoint: `${base}/oauth/token`,
        access_token: "token-old",
        refresh_token: "refresh-1",
      },
    }),
  );
  const { messages } = await run([{ jsonrpc: "2.0", id: 3, method: "tools/list" }], { AGENTRUF_CONFIG_DIR: dir });
  assert.equal(messages[0].result.tools[0].name, "list_numbers");
  const stored = JSON.parse(await readFile(file, "utf8"))[`${base}/mcp`];
  assert.equal(stored.access_token, "token-new");
  assert.equal(stored.refresh_token, "refresh-2");
  if (process.platform !== "win32") assert.equal((await stat(file)).mode & 0o777, 0o600);
});

test("invalid JSON input gets a parse error", async () => {
  const child = spawn(process.execPath, [BIN], { env: { PATH: process.env.PATH, AGENTRUF_API_KEY: "good-key" } });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stdin.end("not json\n");
  await new Promise((r) => child.on("close", r));
  assert.equal(JSON.parse(out).error.code, -32700);
});
