import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

export function seed() {
  const merchants = [
    ["Olympus Coffee", "Dining", -685],
    ["Ares Research", "Income", 385000],
    ["Habitat Market", "Groceries", -8432],
    ["Redline Transit", "Transport", -1250],
    ["Orbital Outfitters", "Shopping", -12600],
    ["Sol Kitchen", "Dining", -4275],
    ["Habitat Market", "Groceries", -6750],
    ["Meridian Rail", "Transport", -3150],
  ];
  const transactions = Array.from({ length: 32 }, (_, i) => {
    const [name, category, cents] = merchants[i % merchants.length];
    return {
      id: "seed-" + i,
      name,
      category,
      cents,
      account: "checking",
      date: new Date(Date.now() - i * 86400000).toISOString(),
    };
  });
  return {
    name: "Alex Morgan",
    email: "alex@example.test",
    accounts: { checking: 825640, savings: 2400000 },
    frozen: false,
    transactions,
    receipts: {},
    events: [],
    provider: process.env.AI_PROVIDER || "openai",
    model: process.env.AI_MODEL || "auto",
    policy: "audit",
    allowedModels: "",
  };
}
let db, pool;
export async function init() {
  const schema = fs.readFileSync(
    new URL("../database/schema.sql", import.meta.url),
    "utf8",
  );
  if (process.env.DATABASE_URL) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query(schema);
    await pool.query(
      "INSERT INTO workspace VALUES (1,$1) ON CONFLICT DO NOTHING",
      [JSON.stringify(seed())],
    );
  } else {
    fs.mkdirSync(process.env.DATA_DIR || ".data", { recursive: true });
    db = new DatabaseSync((process.env.DATA_DIR || ".data") + "/bank.sqlite");
    db.exec(schema);
    db.prepare("INSERT OR IGNORE INTO workspace VALUES (1,?)").run(
      JSON.stringify(seed()),
    );
  }
}
export async function state() {
  const row = pool
    ? (await pool.query("SELECT body FROM workspace WHERE id=1")).rows[0]
    : db.prepare("SELECT body FROM workspace WHERE id=1").get();
  return JSON.parse(row.body);
}
export async function change(fn) {
  if (!pool) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const s = JSON.parse(
        db.prepare("SELECT body FROM workspace WHERE id=1").get().body,
      );
      const result = fn(s);
      db.prepare("UPDATE workspace SET body=? WHERE id=1").run(
        JSON.stringify(s),
      );
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const s = JSON.parse(
      (await c.query("SELECT body FROM workspace WHERE id=1 FOR UPDATE"))
        .rows[0].body,
    );
    const result = fn(s);
    await c.query("UPDATE workspace SET body=$1 WHERE id=1", [
      JSON.stringify(s),
    ]);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function transfer(s, { from, cents, id }) {
  if (
    !["checking", "savings"].includes(from) ||
    !Number.isSafeInteger(cents) ||
    cents < 1 ||
    !/^[-a-z0-9]{1,64}$/i.test(id || "")
  )
    fail(400, "Enter a positive amount and valid account.");
  if (s.receipts[id]) {
    if (s.receipts[id].from !== from || s.receipts[id].cents !== cents)
      fail(409, "Transfer reference already used.");
    return;
  }
  if (cents > s.accounts[from])
    fail(400, "Insufficient funds in the source account.");
  const to = from === "checking" ? "savings" : "checking",
    date = new Date().toISOString();
  s.accounts[from] -= cents;
  s.accounts[to] += cents;
  s.receipts[id] = { from, cents };
  for (const [account, amount, other] of [
    [from, -cents, to],
    [to, cents, from],
  ])
    s.transactions.unshift({
      id: id + account,
      date,
      account,
      cents: amount,
      category: "Transfer",
      name: (amount < 0 ? "To " : "From ") + other,
    });
}
