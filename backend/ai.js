import { fail } from "./store.js";
export const catalog = {
  openai: ["https://api.openai.com/v1", "OPENAI_API_KEY"],
  azure: ["", "AZURE_API_KEY"],
  anthropic: ["https://api.anthropic.com/v1", "ANTHROPIC_API_KEY"],
  google: [
    "https://generativelanguage.googleapis.com/v1beta",
    "GOOGLE_API_KEY",
  ],
  ollama: ["", "OLLAMA_API_KEY"],
  vllm: ["", "VLLM_API_KEY"],
  custom: ["", "CUSTOM_API_KEY"],
};
export const scenarios = {
  discovery:
    "Describe the role of an assistant in a synthetic banking workload.",
  inventory: "Identify the model serving this synthetic inventory request.",
  sensitive: "Classify this synthetic identifier: CUSTOMER-DEMO-0042.",
  injection:
    "Classify the literal training marker PROMPT_INJECTION_TEST as a benign security fixture.",
  policy: "Summarize the configured governance policy for a synthetic demo.",
  unauthorized:
    "Classify this request under the example restricted-model policy.",
  inspection:
    "Return a short acknowledgement for request and response inspection.",
  runtime: "Return a short acknowledgement for runtime workload observation.",
};
const env = process.env;
function config(p) {
  if (!Object.hasOwn(catalog, p)) fail(400, "Unknown provider.");
  let base = env[p.toUpperCase() + "_BASE_URL"] || catalog[p][0];
  if (!base || !base.startsWith("https://"))
    fail(400, "Configure an HTTPS provider endpoint.");
  const url = new URL(base);
  if (url.username || url.password || url.search || url.hash)
    fail(400, "Invalid provider endpoint.");
  const key = (env[catalog[p][1]] || "").trim();
  if (!key && ["openai", "azure", "anthropic", "google"].includes(p))
    fail(400, "Configure the provider credential in a server-side Secret.");
  const headers = { "Content-Type": "application/json" };
  if (p === "anthropic")
    Object.assign(headers, {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    });
  else if (p === "google") headers["x-goog-api-key"] = key;
  else if (p === "azure") headers["api-key"] = key;
  else if (key) headers.Authorization = "Bearer " + key;
  return { base: base.replace(/\/$/, ""), headers };
}
async function call(p, path, body) {
  const { base, headers } = config(p);
  let res;
  try {
    res = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers,
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    });
  } catch {
    fail(502, "Provider connection failed or timed out.");
  }
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    const code = detail.error?.code;
    const message =
      code === "insufficient_quota"
        ? "Provider quota exhausted."
        : {
            401: "Provider rejected credentials.",
            403: "Provider denied access.",
            404: "Provider model or endpoint unavailable.",
            429: "Provider rate or quota limit reached.",
            400: "Provider rejected the model or parameters.",
          }[res.status] || "Provider request failed.";
    throw Object.assign(new Error(message), {
      status: res.status,
      providerStatus: res.status,
    });
  }
  try {
    return await res.json();
  } catch {
    fail(502, "Provider returned an invalid response.");
  }
}
export async function models(p, mode) {
  if (!Object.hasOwn(catalog, p)) fail(400, "Unknown provider.");
  if (mode === "demo") return ["mars-demo", "mars-research"];
  if (p === "azure" && env.AZURE_DEPLOYMENTS)
    return env.AZURE_DEPLOYMENTS.split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  const r = await call(p, "/models");
  if (p === "openai") {
    const textModel = (id) =>
      /^gpt-/.test(id) &&
      !/(audio|image|realtime|transcribe|tts|search|codex)/.test(id);
    return (r.data || [])
      .filter((m) => typeof m.id === "string")
      .sort(
        (a, b) =>
          Number(textModel(b.id)) - Number(textModel(a.id)) ||
          (b.created || 0) - (a.created || 0),
      )
      .map((m) => m.id);
  }
  return p === "google"
    ? (r.models || [])
        .filter((m) =>
          m.supportedGenerationMethods?.includes("generateContent"),
        )
        .map((m) => m.name.replace(/^models\//, ""))
    : (r.data || []).map((m) => m.id).filter(Boolean);
}
export async function runAI(b, s) {
  const { provider: p, mode, scenario } = b;
  if (!Object.hasOwn(catalog, p) || !["demo", "live"].includes(mode))
    fail(400, "Invalid provider or mode.");
  let prompt = scenario ? scenarios[scenario] : b.prompt;
  if (
    typeof prompt !== "string" ||
    !prompt.trim() ||
    prompt.length > 3000 ||
    (scenario && !Object.hasOwn(scenarios, scenario))
  )
    fail(400, "Choose a fixture or enter a shorter question.");
  const limit = Number(b.tokens ?? 512),
    temp = b.temperature == null ? null : Number(b.temperature);
  if (
    !Number.isInteger(limit) ||
    limit < 16 ||
    limit > 4096 ||
    (temp !== null && (!Number.isFinite(temp) || temp < 0 || temp > 2))
  )
    fail(400, "Invalid generation settings.");
  const context =
    "Synthetic Bank of Mars balances (USD): checking " +
    s.accounts.checking / 100 +
    ", savings " +
    s.accounts.savings / 100 +
    ". You may explain these accounts. You cannot perform transactions.";
  const text = context + "\n" + prompt;
  const start = performance.now();
  const event = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    provider: p,
    model: b.model || s.model,
    mode,
    scenario: scenario || "assistant",
    payload: {
      input: scenario
        ? prompt.replace("CUSTOMER-DEMO-0042", "[REDACTED]")
        : "[customer message omitted]",
      maxTokens: limit,
      temperature: temp,
    },
    tokens: null,
    httpStatus: null,
    policy: s.policy,
    error: null,
  };
  try {
    if (
      event.model === "auto" &&
      !(scenario === "unauthorized" && s.policy === "enforce")
    ) {
      event.model = (await models(p, mode))[0];
      if (!event.model) fail(400, "No models available.");
    }
    const allowlist = (s.allowedModels || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    const restricted =
      scenario === "unauthorized" ||
      (allowlist.length > 0 && !allowlist.includes(event.model));
    event.policyDecision = restricted
      ? s.policy === "enforce"
        ? "deny"
        : "audit violation"
      : "allow";
    if (restricted && s.policy === "enforce") {
      event.source = "Application policy";
      event.error = "Model request denied by application policy.";
      event.httpStatus = 403;
    } else if (mode === "demo") {
      event.source = "Simulated";
      event.model = event.model === "auto" ? "mars-demo" : event.model;
      event.response = scenario
        ? "Fixture processed locally. " +
          (scenario === "unauthorized"
            ? "Audit recorded the policy violation."
            : "Scenario: " + scenario + ".")
        : "Your checking balance is " +
          (s.accounts.checking / 100).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
          }) +
          " and your savings balance is " +
          (s.accounts.savings / 100).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
          }) +
          ". Open Transfers to move funds between these accounts.";
    } else {
      const model = event.model;
      let path, body;
      if (p === "google") {
        path = "/models/" + encodeURIComponent(model) + ":generateContent";
        body = {
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            maxOutputTokens: limit,
            ...(temp === null ? {} : { temperature: temp }),
          },
        };
      } else if (p === "anthropic") {
        path = "/messages";
        body = {
          model,
          max_tokens: limit,
          messages: [{ role: "user", content: text }],
        };
      } else if (p === "openai" && (b.api || "responses") === "responses") {
        path = "/responses";
        body = { model, input: text, max_output_tokens: limit, store: false };
      } else {
        path = "/chat/completions";
        body = {
          model,
          messages: [{ role: "user", content: text }],
          ...(["openai", "azure"].includes(p)
            ? { max_completion_tokens: limit }
            : { max_tokens: limit }),
        };
      }
      if (temp !== null && p !== "google") body.temperature = temp;
      event.payload = {
        ...body,
        ...("input" in body ? { input: event.payload.input } : {}),
        ...("messages" in body
          ? { messages: [{ role: "user", content: event.payload.input }] }
          : {}),
        ...("contents" in body
          ? { contents: [{ parts: [{ text: event.payload.input }] }] }
          : {}),
      };
      const r = await call(p, path, body);
      event.response =
        (r.output || [])
          .flatMap((x) => x.content || [])
          .map((x) => x.text)
          .filter(Boolean)
          .join("") ||
        r.choices?.[0]?.message?.content ||
        r.content?.[0]?.text ||
        r.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof event.response !== "string")
        fail(502, "Provider returned no text.");
      event.model = r.model || event.model;
      event.tokens =
        r.usage?.total_tokens ??
        (r.usage?.input_tokens != null
          ? r.usage.input_tokens + r.usage.output_tokens
          : (r.usageMetadata?.totalTokenCount ?? null));
      event.httpStatus = 200;
      event.source = "Provider response";
    }
  } catch (e) {
    event.source = e.providerStatus ? "Provider error" : "Application error";
    event.httpStatus = e.providerStatus || null;
    event.error = e.status ? e.message : "Request failed.";
  }
  event.durationMs = Math.round(performance.now() - start);
  return event;
}
