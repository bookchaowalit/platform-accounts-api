// The built app on HTTPS, as a host serves it, beside a stand-in for the accounts-api that keeps its rows in memory.
import { execFileSync, spawn } from "node:child_process";
import dns from "node:dns";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createServer as createTlsServer } from "node:https";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import next from "next";

const [tlsPort, apiPort] = process.argv.slice(2).map(Number);

// First run: make a throwaway certificate, then start again with Node trusting it (read only at start).
if (!process.env.STAND_IN_KEY) {
  const folder = mkdtempSync(join(tmpdir(), "accounts-e2e-"));
  const key = join(folder, "key.pem");
  const cert = join(folder, "cert.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=accounts.test", "-addext", "subjectAltName=DNS:accounts.test", "-keyout", key, "-out", cert], { stdio: "ignore" });
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, STAND_IN_KEY: key, NODE_EXTRA_CA_CERTS: cert } });
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
  await new Promise((done) => child.on("exit", (code) => process.exit(code ?? 1)));
}
const rows = { identities: [], domains: [], mailboxes: [], accounts: [] };
const received = [];
let nextId = 1;

createServer(async (request, response) => {
  const send = (status, body) => response.writeHead(status, { "content-type": "application/json" }).end(body === undefined ? "" : JSON.stringify(body));
  const url = new URL(request.url, "http://api");
  // For the test itself: every body the web app sent.
  if (url.pathname === "/_received") return send(200, received);
  if (request.headers.authorization !== `Bearer ${process.env.ACCOUNTS_API_TOKEN}`) return send(401, { detail: { error: "unauthorized" } });
  let text = "";
  for await (const chunk of request) text += chunk;
  const body = text ? JSON.parse(text) : undefined;
  if (body) received.push(text);
  if (url.pathname === "/v1/risk-report") {
    const totals = { identity: rows.identities.length, domain: rows.domains.length, mailbox: rows.mailboxes.length, account: rows.accounts.length };
    return send(200, { counts: {}, totals, findings: [] });
  }
  const [, , name, id] = url.pathname.split("/");
  if (!rows[name]) return send(404, {});
  if (request.method === "GET") return send(200, { items: rows[name].filter((row) => row.id > Number(url.searchParams.get("after_id") ?? 0)) });
  if (request.method === "POST") {
    const row = { ...body, id: nextId++, version: 1 };
    rows[name].push(row);
    return send(201, row);
  }
  const at = rows[name].findIndex((row) => row.id === Number(id));
  if (at < 0) return send(404, {});
  if (request.method === "DELETE") {
    rows[name].splice(at, 1);
    return send(204);
  }
  const { expected_version, ...changes } = body;
  if (expected_version !== rows[name][at].version) return send(409, { detail: { error: "version_conflict" } });
  rows[name][at] = { ...rows[name][at], ...changes, version: expected_version + 1 };
  return send(200, rows[name][at]);
}).listen(apiPort, "127.0.0.1");

// The app asks itself for the next page after a save, by its public name: answer that name here.
const lookup = dns.lookup;
dns.lookup = (host, ...rest) => lookup(host === "accounts.test" ? "127.0.0.1" : host, ...rest);
const app = next({ dev: false, hostname: "accounts.test", port: tlsPort });
await app.prepare();
createTlsServer({ key: readFileSync(process.env.STAND_IN_KEY), cert: readFileSync(process.env.NODE_EXTRA_CA_CERTS) }, app.getRequestHandler()).listen(tlsPort, "127.0.0.1");
