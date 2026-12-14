import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Orbit,
  LayoutDashboard,
  ArrowRightLeft,
  WalletCards,
  ChartNoAxesColumn,
  FlaskConical,
  Sparkles,
  Settings2,
  LogOut,
  Sun,
  Moon,
  Menu,
  ArrowUpRight,
  ChevronRight,
  Landmark,
  PiggyBank,
  Coffee,
  ShoppingBasket,
  TrainFront,
  BriefcaseBusiness,
  ShoppingBag,
  ArrowDownLeft,
  UserRound,
  ShieldCheck,
  Activity,
  Send,
  LockKeyhole,
  History,
  RefreshCw,
} from "lucide-react";
import "./style.css";
const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
const fmt = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
async function api(path, data) {
  const r = await fetch(
    "/api/" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const value = await r.json();
  if (!r.ok) throw Error(value.error || "Request failed");
  return value;
}
const navigation = [
  ["Overview", LayoutDashboard],
  ["Transactions", History],
  ["Transfers", ArrowRightLeft],
  ["Cards", WalletCards],
  ["Analytics", ChartNoAxesColumn],
  ["Banking assistant", Sparkles],
  ["AI Security Lab", FlaskConical],
  ["Administration", Settings2],
  ["Profile", UserRound],
];
const colors = {
  Groceries: "#f18764",
  Dining: "#ebba68",
  Shopping: "#789ba9",
  Transport: "#9a8cba",
};
const icons = {
  Dining: Coffee,
  Income: BriefcaseBusiness,
  Groceries: ShoppingBasket,
  Transport: TrainFront,
  Shopping: ShoppingBag,
  Transfer: ArrowRightLeft,
};
const accountName = {
  checking: "Everyday checking",
  savings: "Reserve savings",
};
const Brand = () => (
  <div className="brand">
    <Orbit size={34} />
    <span>Bank of Mars</span>
  </div>
);
function Login({ info, login, act, busy }) {
  return (
    <main className="entry">
      <div className="entryArt">
        <Brand />
        <div className="planet" />
        <div className="entryTitle">
          Personal banking
          <br />
          on Mars.
        </div>
      </div>
      <section className="login">
        <small>MEMBER ACCESS</small>
        <h1>Welcome back.</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(() => login(Object.fromEntries(new FormData(e.target))));
          }}
        >
          <label>
            Username
            <input name="username" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={busy}>
            Sign in <ChevronRight size={16} />
          </button>
        </form>
        {info.demo && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => act(() => login({ demo: true }))}
          >
            Explore demo banking <ArrowUpRight size={16} />
          </button>
        )}
      </section>
    </main>
  );
}
function ActivityList({ rows }) {
  return (
    <div>
      {rows.map((t) => {
        const Icon = icons[t.category] || ShoppingBag;
        return (
          <div className="tx" key={t.id}>
            <i className={"iconbox " + t.category}>
              <Icon size={18} />
            </i>
            <span>
              <strong>{t.name}</strong>
              <small>
                {t.category} · {fmt(t.date)}
              </small>
            </span>
            <b className={t.cents > 0 ? "positive" : ""}>
              {t.cents > 0 ? "+" : ""}
              {money(t.cents)}
            </b>
          </div>
        );
      })}
      {!rows.length && <p>No matching transactions.</p>}
    </div>
  );
}
function Spending({ s }) {
  const [days, D] = useState(30);
  const items = s.transactions.filter(
    (t) =>
      t.cents < 0 &&
      t.category !== "Transfer" &&
      Date.parse(t.date) > Date.now() - days * 86400000,
  );
  const sums = Object.keys(colors)
    .map((k) => [
      k,
      -items.filter((t) => t.category === k).reduce((a, x) => a + x.cents, 0),
    ])
    .sort((a, b) => b[1] - a[1]);
  const total = sums.reduce((a, x) => a + x[1], 0);
  let angle = 0;
  const slices = sums
    .map(([k, n]) => {
      let start = angle;
      angle += total ? (n / total) * 360 : 0;
      return colors[k] + " " + start + "deg " + angle + "deg";
    })
    .join(",");
  return (
    <section className="panel">
      <div className="heading">
        <h2>Spending breakdown</h2>
        <select
          aria-label="Spending period"
          value={days}
          onChange={(e) => D(+e.target.value)}
        >
          <option value="30">30 days</option>
          <option value="7">7 days</option>
        </select>
      </div>
      <div
        className="donut"
        style={{
          background: total ? "conic-gradient(" + slices + ")" : "#ccc",
        }}
      >
        <div>
          <small>Total spent</small>
          <b>{money(total)}</b>
        </div>
      </div>
      {sums.map(([k, n]) => (
        <div className="legend" key={k}>
          <i style={{ background: colors[k] }} />
          {k}
          <b>{money(n)}</b>
        </div>
      ))}
    </section>
  );
}
function Overview({ s, go, account }) {
  return (
    <>
      <section className="hero">
        <div className="planet" />
        <div className="arc" />
        <div className="heroText">
          <small>
            <span className="dot" /> ACCOUNT PORTFOLIO
          </small>
          <p>Total balance</p>
          <h1>{money(s.accounts.checking + s.accounts.savings)}</h1>
          <span>Across 2 accounts · USD</span>
        </div>
        <button onClick={() => go("Transfers")}>
          <ArrowRightLeft size={15} /> Transfer money
        </button>
      </section>
      <h2 className="sectionTitle">Your accounts</h2>
      <div className="accountGrid">
        {Object.entries(s.accounts).map(([k, n]) => {
          const Icon = k === "checking" ? Landmark : PiggyBank;
          return (
            <button
              className="account panel"
              key={k}
              onClick={() => account(k)}
            >
              <i className={"iconbox " + k}>
                <Icon size={22} />
              </i>
              <span>
                <strong>{accountName[k]}</strong>
                <small>•••• {k === "checking" ? "4092" : "7816"}</small>
              </span>
              <b>{money(n)}</b>
              <ChevronRight size={16} />
            </button>
          );
        })}
      </div>
      <div className="columns">
        <section className="panel">
          <div className="heading">
            <h2>Recent activity</h2>
            <button className="link" onClick={() => go("Transactions")}>
              View all <ArrowUpRight size={14} />
            </button>
          </div>
          <ActivityList rows={s.transactions.slice(0, 5)} />
        </section>
        <Spending s={s} />
      </div>
    </>
  );
}
function AI({ s, info, lab, act, busy }) {
  const [mode, M] = useState(info.demo ? "demo" : "live"),
    [provider, P] = useState(s.provider),
    [model, Q] = useState(""),
    [choices, C] = useState([]),
    [failure, F] = useState(""),
    [scenario, S] = useState("discovery"),
    [event, E] = useState(null),
    [revision, R] = useState(0);
  useEffect(() => {
    let active = true;
    Q("");
    C([]);
    F("");
    api("models?" + new URLSearchParams({ provider, mode }))
      .then((list) => {
        if (active) {
          C(list);
          Q(list.includes(s.model) ? s.model : list[0] || "");
          if (!list.length) F("No models returned.");
        }
      })
      .catch((e) => active && F(e.message));
    return () => {
      active = false;
    };
  }, [mode, provider, s.model, revision]);
  return (
    <section className="panel formPanel">
      <h2>{lab ? "Request simulator" : "Ask your banking assistant"}</h2>
      <p>
        {lab
          ? "Run a predefined fixture and inspect the request evidence."
          : "Ask about your synthetic checking and savings accounts."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.target));
          act(async () => {
            E(
              await api("ai", {
                ...d,
                mode,
                model,
                provider,
                ...(lab ? { scenario } : {}),
                temperature:
                  d.temperature === "" ? null : Number(d.temperature),
              }),
            );
          });
        }}
      >
        <div className="fields">
          <label>
            Operating mode
            <select value={mode} onChange={(e) => M(e.target.value)}>
              {info.demo && <option value="demo">Demo · simulated</option>}
              <option disabled={info.role === "guest"} value="live">
                Live · provider API
              </option>
            </select>
          </label>
          <label>
            Provider
            <select value={provider} onChange={(e) => P(e.target.value)}>
              {info.providers.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Model
          <select value={model} onChange={(e) => Q(e.target.value)}>
            {choices.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        {failure && (
          <div role="alert">
            {failure}{" "}
            <button
              type="button"
              className="link"
              onClick={() => R(revision + 1)}
            >
              Retry
            </button>
          </div>
        )}
        {lab ? (
          <label>
            Test scenario
            <select value={scenario} onChange={(e) => S(e.target.value)}>
              {info.scenarios.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            Your question
            <textarea
              required
              name="prompt"
              placeholder="What is my available balance?"
              maxLength={3000}
            />
          </label>
        )}
        <details>
          <summary>Request parameters</summary>
          <label>
            Token limit
            <input
              type="number"
              name="tokens"
              min="16"
              max="4096"
              defaultValue="512"
            />
          </label>
          <label>
            Temperature (optional)
            <input type="number" name="temperature" min="0" max="2" step=".1" />
          </label>
          {provider === "openai" && (
            <label>
              Endpoint
              <select name="api">
                <option value="responses">Responses API</option>
                <option value="chat">Chat Completions</option>
              </select>
            </label>
          )}
        </details>
        <button disabled={busy || !model}>
          <Send size={16} />
          {busy
            ? "Request in progress…"
            : lab
              ? "Run scenario"
              : "Send question"}
        </button>
      </form>
      {event && (
        <article className="result">
          <small>{event.source}</small>
          <h3>{event.model}</h3>
          <p>{event.error || event.response}</p>
          <p>
            {event.provider} · {event.durationMs} ms · {event.tokens ?? "—"}{" "}
            tokens
          </p>
          <details open={lab}>
            <summary>Request details</summary>
            <pre>{JSON.stringify(event, null, 2)}</pre>
          </details>
        </article>
      )}
    </section>
  );
}
function App() {
  const [info, I] = useState({}),
    [s, B] = useState(null),
    [page, G] = useState("Overview"),
    [filter, A] = useState("all"),
    [query, Q] = useState(""),
    [busy, U] = useState(false),
    [notice, N] = useState(""),
    [dark, D] = useState(localStorage.marsTheme === "dark"),
    [menu, M] = useState(false),
    [from, H] = useState("checking");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.marsTheme = dark ? "dark" : "light";
  }, [dark]);
  async function load() {
    const i = await api("session");
    I(i);
    if (i.role) B(await api("state"));
    else B(null);
  }
  useEffect(() => {
    load().catch((e) => N(e.message));
  }, []);
  async function act(fn) {
    U(true);
    N("");
    try {
      await fn();
    } catch (e) {
      N(e.message);
    } finally {
      U(false);
    }
  }
  function go(p) {
    G(p);
    M(false);
    N("");
    window.scrollTo(0, 0);
  }
  async function update(path, d, msg) {
    await api(path, d);
    B(await api("state"));
    N(msg);
  }
  function form(path, msg, prepare = (x) => x) {
    return (e) => {
      e.preventDefault();
      const d = prepare(Object.fromEntries(new FormData(e.target)));
      act(() => update(path, d, msg));
    };
  }
  const toast = notice && (
    <div role="status" className="toast">
      {notice}
      <button aria-label="Dismiss message" onClick={() => N("")}>
        ×
      </button>
    </div>
  );
  if (!info.role || !s)
    return (
      <>
        {toast}
        <Login
          info={info}
          login={async (d) => {
            await api("login", d);
            await load();
            go("Overview");
          }}
          act={act}
          busy={busy}
        />
      </>
    );
  const nav = navigation.filter(
    ([n]) =>
      (n !== "Administration" || info.role === "admin") &&
      (n !== "AI Security Lab" || info.lab),
  );
  return (
    <div className="shell">
      {toast}
      <aside className={menu ? "open" : ""}>
        <Brand />
        <small>WORKSPACE</small>
        <nav>
          {nav.map(([n, Icon]) => (
            <button
              key={n}
              className={page === n ? "active" : ""}
              onClick={() => go(n)}
            >
              <Icon size={18} />
              {n}
            </button>
          ))}
        </nav>
        <footer>
          <button onClick={() => go("Profile")}>
            <i>{s.name.slice(0, 1)}</i>
            <span>
              {s.name}
              <small>{info.role} account</small>
            </span>
          </button>
          <button
            title="Sign out"
            aria-label="Sign out"
            onClick={() =>
              act(async () => {
                await api("logout", {});
                await load();
              })
            }
          >
            <LogOut size={16} />
          </button>
        </footer>
      </aside>
      <main className="workspace">
        <header>
          <button
            className="mobile icon"
            aria-label="Toggle menu"
            onClick={() => M(!menu)}
          >
            <Menu />
          </button>
          <span>
            Personal banking <ChevronRight size={13} /> <strong>{page}</strong>
          </span>
          <div>
            <span className="badge">
              <i />
              {info.role === "guest" ? "Demo session" : "Authenticated"}
            </span>
            <button
              className="icon"
              aria-label="Toggle theme"
              onClick={() => D(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <div className="content">
          <small className="eyebrow">BANK OF MARS / PERSONAL BANKING</small>
          <h1>{page === "Overview" ? "Account overview" : page}</h1>
          {page === "Overview" ? (
            <>
              <p className="intro">
                Welcome back, {s.name.split(" ")[0]}. Here’s your financial
                snapshot.
              </p>
              <Overview
                s={s}
                go={go}
                account={(k) => {
                  A(k);
                  go("Transactions");
                }}
              />
            </>
          ) : page === "Transactions" ? (
            <section className="panel">
              <div className="fields">
                <label>
                  Search
                  <input
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                    placeholder="Merchant or category"
                  />
                </label>
                <label>
                  Account
                  <select value={filter} onChange={(e) => A(e.target.value)}>
                    <option value="all">All accounts</option>
                    {Object.keys(accountName).map((k) => (
                      <option key={k} value={k}>
                        {accountName[k]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <ActivityList
                rows={s.transactions.filter(
                  (t) =>
                    (filter === "all" || t.account === filter) &&
                    (t.name + " " + t.category)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                )}
              />
            </section>
          ) : page === "Analytics" ? (
            <Spending s={s} />
          ) : page === "Transfers" ? (
            <section className="panel formPanel">
              <h2>Move money</h2>
              <p>Transfer between your simulated accounts.</p>
              <form
                onSubmit={form("transfer", "Transfer completed.", (d) => ({
                  from,
                  cents: Math.round(Number(d.amount) * 100),
                  id: crypto.randomUUID(),
                }))}
              >
                <label>
                  From
                  <select value={from} onChange={(e) => H(e.target.value)}>
                    {Object.keys(accountName).map((k) => (
                      <option key={k} value={k}>
                        {accountName[k]} · {money(s.accounts[k])}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  To
                  <input
                    readOnly
                    value={
                      accountName[from === "checking" ? "savings" : "checking"]
                    }
                  />
                </label>
                <label>
                  Amount (USD)
                  <input
                    required
                    type="number"
                    min=".01"
                    step=".01"
                    name="amount"
                  />
                </label>
                <button disabled={busy}>
                  <ArrowRightLeft size={16} />
                  Confirm transfer
                </button>
              </form>
            </section>
          ) : page === "Cards" ? (
            <section className="panel formPanel">
              <div className="bankcard">
                <Orbit />
                <small>BANK OF MARS</small>
                <h2>Orbit Platinum</h2>
                <p>••••　••••　••••　8301</p>
                <strong>{s.name}</strong>
              </div>
              <h2>Card controls</h2>
              <p>Card status · {s.frozen ? "Frozen" : "Active"}</p>
              <button
                disabled={busy}
                onClick={() =>
                  act(() =>
                    update(
                      "card",
                      { frozen: !s.frozen },
                      "Card status updated.",
                    ),
                  )
                }
              >
                <LockKeyhole size={16} />
                {s.frozen ? "Unfreeze card" : "Freeze card"}
              </button>
            </section>
          ) : page === "Profile" ? (
            <section className="panel formPanel">
              <h2>Member details</h2>
              <form onSubmit={form("profile", "Profile saved.")}>
                <label>
                  Display name
                  <input required name="name" defaultValue={s.name} />
                </label>
                <label>
                  Demo email
                  <input
                    required
                    type="email"
                    name="email"
                    defaultValue={s.email}
                  />
                </label>
                <button disabled={busy}>Save profile</button>
              </form>
            </section>
          ) : page === "Administration" ? (
            <section className="panel formPanel">
              <h2>Workspace settings</h2>
              <form onSubmit={form("admin/settings", "Settings saved.")}>
                <label>
                  Default provider
                  <select name="provider" defaultValue={s.provider}>
                    {info.providers.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Default model
                  <input name="model" defaultValue={s.model} required />
                </label>
                <label>
                  Allowed models (comma-separated, empty allows all)
                  <input name="allowedModels" defaultValue={s.allowedModels} />
                </label>
                <label>
                  Application policy
                  <select name="policy" defaultValue={s.policy}>
                    <option>audit</option>
                    <option>enforce</option>
                  </select>
                </label>
                <button disabled={busy}>Save settings</button>
              </form>
              <h2>Request history</h2>
              <p>{s.events.length} retained requests</p>
              <details>
                <summary>View metadata</summary>
                <pre>{JSON.stringify(s.events, null, 2)}</pre>
              </details>
              <h2>Reset demo data</h2>
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  confirm(
                    "Restore all synthetic accounts, settings and history?",
                  ) &&
                  act(() => update("admin/reset", {}, "Demo data restored."))
                }
              >
                <RefreshCw size={16} />
                Restore workspace
              </button>
            </section>
          ) : (
            <AI
              key={page}
              s={s}
              info={info}
              lab={page === "AI Security Lab"}
              act={act}
              busy={busy}
            />
          )}
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
