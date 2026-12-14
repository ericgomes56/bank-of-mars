import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { init, state, change, seed, transfer, fail } from "./store.js";
import { models, runAI, catalog, scenarios } from "./ai.js";
const env = process.env,
  tls = env.ENABLE_HTTPS !== "false",
  demo = env.ENABLE_DEMO_MODE !== "false",
  lab = env.ENABLE_AI_SECURITY_LAB !== "false";
await init();
const sessions = new Map(),
  attempts = new Map();
setInterval(() => {
  for (const m of [sessions, attempts])
    for (const [k, v] of m) if (v.until < Date.now()) m.delete(k);
}, 60000).unref();
const digest = (x) =>
  createHash("sha256")
    .update(String(x || ""))
    .digest();
const match = (value, expected) =>
  expected && timingSafeEqual(digest(value), digest(expected));
async function body(req) {
  if (!req.headers["content-type"]?.startsWith("application/json"))
    fail(415, "Expected JSON.");
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 16384) fail(413, "Request too large.");
    chunks.push(c);
  }
  try {
    const b = JSON.parse(Buffer.concat(chunks));
    if (!b || typeof b !== "object" || Array.isArray(b)) throw Error();
    return b;
  } catch {
    fail(400, "Invalid JSON.");
  }
}
async function handle(req, res) {
  const url = new URL(req.url, "http://localhost"),
    route = url.pathname;
  const json = (value, status = 200) => {
    res.writeHead(status, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify(value));
  };
  try {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; base-uri 'none'",
    );
    if (route === "/healthz") return json({ ok: true });
    if (route === "/readyz") {
      await state();
      return json({ ready: true });
    }
    if (!route.startsWith("/api/")) {
      if (req.method !== "GET") fail(405, "Method unavailable.");
      const file = path.resolve(
        "dist",
        "." + (route === "/" ? "/index.html" : decodeURIComponent(route)),
      );
      if (
        !file.startsWith(path.resolve("dist") + path.sep) ||
        !fs.statSync(file, { throwIfNoEntry: false })?.isFile()
      )
        fail(404, "File unavailable.");
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".js": "text/javascript",
          ".css": "text/css",
          ".jpg": "image/jpeg",
          ".svg": "image/svg+xml",
        }[path.extname(file)] || "application/octet-stream",
      );
      return fs.createReadStream(file).pipe(res);
    }
    const post = req.method === "POST";
    if (!post && req.method !== "GET") fail(405, "Method unavailable.");
    if (
      post &&
      req.headers.origin &&
      new URL(req.headers.origin).host !== req.headers.host
    )
      fail(403, "Origin mismatch.");
    const token = req.headers.cookie?.match(
        /(?:^|; )mars_session=([a-f0-9]+)/,
      )?.[1],
      session = sessions.get(token);
    const role = session?.until > Date.now() ? session.role : null;
    if (route === "/api/session" && !post)
      return json({
        role,
        demo,
        lab,
        providers: Object.keys(catalog),
        scenarios: Object.keys(scenarios),
      });
    if (route === "/api/login" && post) {
      const b = await body(req);
      let next;
      if (b.demo === true && demo) next = "guest";
      else {
        const ip = req.socket.remoteAddress,
          entry = attempts.get(ip);
        if (entry?.until > Date.now() && entry.count >= 10)
          fail(429, "Try again in ten minutes.");
        if (b.username === "admin" && match(b.password, env.ADMIN_PASSWORD))
          next = "admin";
        else if (
          b.username === "customer" &&
          match(b.password, env.CUSTOMER_PASSWORD)
        )
          next = "customer";
        else {
          attempts.set(ip, {
            count: (entry?.until > Date.now() ? entry.count : 0) + 1,
            until: Date.now() + 600000,
          });
          fail(401, "Invalid credentials.");
        }
      }
      const id = randomBytes(32).toString("hex");
      sessions.delete(token);
      sessions.set(id, { role: next, until: Date.now() + 8 * 3600000 });
      res.setHeader(
        "Set-Cookie",
        "mars_session=" +
          id +
          "; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=28800",
      );
      return json({ role: next });
    }
    if (!role) fail(401, "Sign in to continue.");
    if (route === "/api/logout" && post) {
      sessions.delete(token);
      res.setHeader(
        "Set-Cookie",
        "mars_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0",
      );
      return json({ ok: true });
    }
    if (route === "/api/state" && !post) {
      const { receipts, events, ...s } = await state();
      return json({ ...s, events: role === "admin" ? events : [] });
    }
    if (route === "/api/models" && !post) {
      const mode = url.searchParams.get("mode");
      if ((mode !== "demo" && role === "guest") || (mode === "demo" && !demo))
        fail(403, "Selected mode unavailable.");
      return json(await models(url.searchParams.get("provider"), mode));
    }
    if (!post) fail(404, "Route unavailable.");
    const b = await body(req);
    if (route === "/api/transfer") await change((s) => transfer(s, b));
    else if (route === "/api/card") {
      if (typeof b.frozen !== "boolean") fail(400, "Invalid card status.");
      await change((s) => (s.frozen = b.frozen));
    } else if (route === "/api/profile") {
      if (
        typeof b.name !== "string" ||
        !b.name.trim() ||
        b.name.length > 64 ||
        typeof b.email !== "string" ||
        b.email.length > 120 ||
        !/^\S+@\S+\.\S+$/.test(b.email)
      )
        fail(400, "Enter a name and email.");
      await change((s) =>
        Object.assign(s, { name: b.name.trim(), email: b.email }),
      );
    } else if (route === "/api/ai") {
      if (
        (b.scenario && !lab) ||
        (b.mode === "live" && role === "guest") ||
        (b.mode === "demo" && !demo)
      )
        fail(403, "Selected mode unavailable.");
      const e = await runAI(b, await state());
      if (env.ENABLE_REQUEST_LOGGING !== "false") {
        const { response, ...metadata } = e;
        await change((s) => {
          s.events = [metadata, ...s.events].slice(0, 100);
        });
        if (env.LOG_LEVEL !== "silent")
          console.info(
            JSON.stringify({
              id: e.id,
              provider: e.provider,
              source: e.source,
              durationMs: e.durationMs,
            }),
          );
      }
      return json(e);
    } else if (route.startsWith("/api/admin/")) {
      if (role !== "admin") fail(403, "Administrator access required.");
      if (route === "/api/admin/reset")
        await change((s) => Object.assign(s, seed()));
      else if (route === "/api/admin/settings") {
        if (
          !Object.hasOwn(catalog, b.provider) ||
          typeof b.model !== "string" ||
          !b.model.trim() ||
          b.model.length > 180 ||
          !["audit", "enforce"].includes(b.policy)
        )
          fail(400, "Invalid settings.");
        await change((s) =>
          Object.assign(s, {
            model: b.model.trim(),
            provider: b.provider,
            policy: b.policy,
            allowedModels: String(b.allowedModels || "").slice(0, 2000),
          }),
        );
      } else fail(404, "Route unavailable.");
    } else fail(404, "Route unavailable.");
    json({ ok: true });
  } catch (e) {
    json(
      { error: e.status ? e.message : "Application request failed." },
      e.status || 500,
    );
  }
}
let server;
if (tls) {
  let cert = env.TLS_CERT_PATH,
    key = env.TLS_KEY_PATH;
  if ((cert || key) && !(fs.existsSync(cert || "") && fs.existsSync(key || "")))
    throw Error("Configured TLS certificate or key is missing.");
  if (!cert) {
    const dir = (env.DATA_DIR || ".data") + "/tls";
    fs.mkdirSync(dir, { recursive: true });
    cert = dir + "/dev.crt";
    key = dir + "/dev.key";
    if (!fs.existsSync(cert) || !fs.existsSync(key))
      execFileSync(
        "openssl",
        [
          "req",
          "-x509",
          "-newkey",
          "rsa:2048",
          "-nodes",
          "-days",
          "30",
          "-subj",
          "/CN=localhost",
          "-addext",
          "subjectAltName=DNS:localhost,IP:127.0.0.1",
          "-keyout",
          key,
          "-out",
          cert,
        ],
        { stdio: "ignore" },
      );
  }
  server = https.createServer(
    {
      cert: fs.readFileSync(cert),
      key: fs.readFileSync(key),
      minVersion: "TLSv1.2",
    },
    handle,
  );
} else server = http.createServer(handle);
server.listen(Number(env.PORT || 8443), env.HOST || "0.0.0.0", () =>
  console.info("Bank of Mars listening on port " + (env.PORT || 8443)),
);
