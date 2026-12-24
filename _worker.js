// Server side: the same agents for the page (/api/check, streamed) and for other agents (/mcp).
import { merge, run } from "./agents.js";
import { HEADLINE } from "./checker.js";
import trained from "./clause-model.json";
import { rules, search } from "./logic.js";

// Kept under the 10,000 neurons a day that cost nothing.
const DAILY = 9000;
const hits = new Map();
const tooMany = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 12;
};

function deps(env) {
  const day = () => `n:${new Date().toISOString().slice(0, 10)}`;
  const used = async () => Number((await env.CACHE?.get(day())) || 0);
  return {
    fetcher: (u, init) => fetch(u, init),
    ai: env.AI ? (model, input) => env.AI.run(model, input) : null,
    cache: env.CACHE && {
      get: (k) => env.CACHE.get(k, "json"),
      put: (k, v) => env.CACHE.put(k, JSON.stringify(v), { expirationTtl: 2592000 }),
    },
    budget: {
      left: async () => (await used()) < DAILY,
      spend: async (n) => env.CACHE?.put(day(), String((await used()) + Math.ceil(n)), { expirationTtl: 172800 }),
    },
  };
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, mcp-protocol-version, mcp-session-id", "access-control-allow-methods": "GET, POST, OPTIONS" };
const json = (body, status = 200) => Response.json(body, { status, headers: CORS });

const readInput = (body) => {
  const url = typeof body?.url === "string" ? body.url.slice(0, 2000) : "";
  const text = typeof body?.text === "string" ? body.text.slice(0, 60000) : "";
  return url ? { url } : text.length >= 40 ? { text } : null;
};

const TOOLS = [
  {
    name: "check_contest_rules",
    description: "Says whether a person may enter a contest, quoting each rule from the page. Give the rules as a public https url or as text. The verdict 'open' is not a yes: it means no rule found blocks the person.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public https address of the contest or rules page." },
        text: { type: "string", description: "The rules as text, instead of a url." },
        age: { type: "integer" }, student: { type: "boolean" }, country: { type: "string", description: "Country of residence, in English." },
      },
    },
  },
  { name: "list_open_contests", description: "Open hackathons and data competitions read by hand, soonest deadline first.", inputSchema: { type: "object", properties: { query: { type: "string" }, cashOnly: { type: "boolean" } } } },
  { name: "get_contest", description: "Quoted eligibility lines and what an entry needs, for one listed contest.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
];

async function callTool(name, args, env) {
  if (name === "list_open_contests") return search({ query: args.query, cashOnly: args.cashOnly === true });
  if (name === "get_contest") return rules(args.id);
  if (name !== "check_contest_rules") throw new Error("No such tool.");
  const input = readInput(args);
  if (!input) throw new Error("Give a url, or at least a few lines of text.");
  const done = await run(input, deps(env), () => {});
  const profile = { age: Number.isInteger(args.age) ? args.age : undefined, isStudent: typeof args.student === "boolean" ? args.student : undefined, country: typeof args.country === "string" ? args.country : undefined };
  const answer = merge(done.text, profile, trained, done.claims);
  return {
    verdict: answer.verdict, headline: HEADLINE[answer.verdict],
    rules: answer.found.map((f) => ({ effect: f.effect, kind: f.kind, quote: f.sentence, why: f.why, foundBy: f.by })),
    aiReadersUsed: done.ai, claimsStruckOut: done.dropped.length,
    note: "It can miss a rule. The organiser's page is the authority.",
  };
}

async function mcp(message, env) {
  const { id, method, params = {} } = message || {};
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  if (method === "initialize") return ok({ protocolVersion: params.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "challenge-desk", version: "1.1.0" } });
  if (method === "ping") return ok({});
  if (method === "tools/list") return ok({ tools: TOOLS });
  if (method === "tools/call") {
    try {
      const result = await callTool(params.name, params.arguments || {}, env);
      return ok({ content: [{ type: "text", text: JSON.stringify(result) }] });
    } catch (e) {
      return ok({ content: [{ type: "text", text: String(e.message || e) }], isError: true });
    }
  }
  return { jsonrpc: "2.0", id: id ?? null, error: { code: -32601, message: "Unknown method" } };
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname !== "/mcp" && !pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (pathname === "/api/health") return json({ ai: !!env.AI, cache: !!env.CACHE, budgetLeft: await deps(env).budget.left() });
    if (pathname !== "/mcp" && pathname !== "/api/check") return json({ error: "Not found" }, 404);
    if (request.method !== "POST") return json({ error: "Send a POST request." }, 405);
    if (tooMany(request.headers.get("cf-connecting-ip") || "")) return json({ error: "Too many requests. Wait a minute." }, 429);
    const raw = await request.text();
    if (raw.length > 120000) return json({ error: "That is too long." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: "Send JSON." }, 400); }

    if (pathname === "/mcp") {
      if (body?.id === undefined) return new Response(null, { status: 202, headers: CORS });
      return json(await mcp(body, env));
    }
    const input = readInput(body);
    if (!input) return json({ error: "Send a url, or at least a few lines of text." }, 400);
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();
    const emit = (event) => writer.write(encoder.encode(JSON.stringify(event) + "\n")).catch(() => {});
    ctx.waitUntil(run(input, deps(env), emit).catch((e) => emit({ step: "error", note: e.message })).finally(() => writer.close().catch(() => {})));
    return new Response(readable, { headers: { ...CORS, "content-type": "application/x-ndjson", "cache-control": "no-store" } });
  },
};
