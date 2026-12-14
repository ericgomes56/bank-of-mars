import test from "node:test";
import assert from "node:assert/strict";
import { seed, transfer } from "../backend/store.js";
import { runAI, models } from "../backend/ai.js";
test("transfer is balanced, replayable and rejects overdrafts", () => {
  const s = seed(),
    request = { from: "checking", cents: 100, id: "abc" };
  transfer(s, request);
  transfer(s, request);
  assert.equal(s.accounts.checking, 825540);
  assert.equal(s.accounts.savings, 2400100);
  assert.equal(s.transactions.length, 34);
  assert.throws(() => transfer(s, { ...request, cents: 200 }));
  assert.throws(() => transfer(s, { ...request, id: "new", cents: 99999999 }));
});
test("local governance records attribution and omits the fixture identifier", async () => {
  const s = seed();
  let e = await runAI(
    { mode: "demo", provider: "openai", model: "auto", scenario: "sensitive" },
    s,
  );
  assert.equal(e.source, "Simulated");
  assert.ok(!JSON.stringify(e.payload).includes("0042"));
  assert.equal(e.httpStatus, null);
  s.policy = "enforce";
  e = await runAI(
    { mode: "live", provider: "openai", scenario: "unauthorized" },
    s,
  );
  assert.equal(e.source, "Application policy");
  assert.equal(e.httpStatus, 403);
});
test("OpenAI discovery, Responses, Chat, quota and unavailable models", async (t) => {
  process.env.OPENAI_API_KEY = "test-placeholder";
  const fetchMock = t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.endsWith("/models"))
      return Response.json({ data: [{ id: "gpt-fixture" }] });
    const b = JSON.parse(options.body);
    if (b.model === "quota")
      return Response.json(
        { error: { code: "insufficient_quota" } },
        { status: 429 },
      );
    if (b.model === "missing") return Response.json({}, { status: 404 });
    if (url.endsWith("/responses"))
      return Response.json({
        output: [{ content: [{ text: "ok" }] }],
        usage: { total_tokens: 21 },
      });
    assert.ok(b.messages);
    return Response.json({ choices: [{ message: { content: "chat" } }] });
  });
  assert.deepEqual(await models("openai", "live"), ["gpt-fixture"]);
  const input = {
    provider: "openai",
    mode: "live",
    model: "auto",
    scenario: "inspection",
  };
  assert.equal((await runAI(input, seed())).tokens, 21);
  assert.equal(
    (await runAI({ ...input, api: "chat" }, seed())).response,
    "chat",
  );
  for (const [model, status] of [
    ["quota", 429],
    ["missing", 404],
  ]) {
    const e = await runAI({ ...input, model }, seed());
    assert.equal(e.source, "Provider error");
    assert.equal(e.httpStatus, status);
  }
  assert.ok(fetchMock.mock.callCount() >= 6);
  delete process.env.OPENAI_API_KEY;
});
