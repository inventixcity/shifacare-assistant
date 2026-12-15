import "server-only";

export type LLMMessage = { role: "user" | "assistant"; content: string };
export type LLMProvider = "openrouter" | "gemini" | "groq";

export class LLMUnavailableError extends Error {
  constructor(message = "No AI provider is available") {
    super(message);
    this.name = "LLMUnavailableError";
  }
}

type ProviderCfg = { name: LLMProvider; url: string; key: string | undefined; model: string };

function providers(): ProviderCfg[] {
  return [
    {
      name: "openrouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      key: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free",
    },
    {
      name: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    },
    {
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    },
  ];
}

function parseJsonLoose(raw: string): unknown {
  let s = raw.trim();
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(s);
  } catch {
    const a = s.indexOf("{");
    const b = s.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(s.slice(a, b + 1));
    throw new Error("Model did not return JSON");
  }
}

/** Providers whose key was rejected recently (name -> retry-after timestamp). */
const dead = new Map<LLMProvider, number>();

async function callOne(p: ProviderCfg, system: string, messages: LLMMessage[], timeoutMs: number): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const body: Record<string, unknown> = {
      model: p.model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, ...messages],
    };
    if (p.name === "gemini" && /2\.5-flash/.test(p.model)) body.reasoning_effort = "none";
    const headers: Record<string, string> = { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` };
    if (p.name === "openrouter") {
      const extra = (process.env.OPENROUTER_FALLBACK_MODELS || "").split(",").map((m) => m.trim()).filter(Boolean);
      if (extra.length) body.models = [p.model, ...extra].slice(0, 3);
      headers["X-Title"] = "ShifaCare Assistant";
    }
    const res = await fetch(p.url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      // A rejected key will not start working mid-demo: skip that provider for a while so replies stay fast.
      if (res.status === 401 || res.status === 403) dead.set(p.name, Date.now() + 10 * 60_000);
      throw new Error(`${p.name} HTTP ${res.status}`);
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error(`${p.name} returned empty content`);
    return parseJsonLoose(content);
  } finally {
    clearTimeout(timer);
  }
}

/** Calls OpenRouter first, then Gemini, then Groq (OpenAI-compatible, JSON mode, temperature 0). */
export async function callLLMJson(opts: {
  system: string;
  messages: LLMMessage[];
  timeoutMs?: number;
}): Promise<{ data: unknown; provider: LLMProvider }> {
  // One shared budget for all providers: a slow free model must never make the patient wait.
  const budgetMs = opts.timeoutMs ?? Number(process.env.LLM_BUDGET_MS || 4500);
  const deadline = Date.now() + budgetMs;
  const errors: string[] = [];
  for (const p of providers()) {
    const timeoutMs = deadline - Date.now();
    if (timeoutMs < 800) break;
    if (!p.key) continue;
    if ((dead.get(p.name) ?? 0) > Date.now()) continue;
    try {
      const data = await callOne(p, opts.system, opts.messages, timeoutMs);
      return { data, provider: p.name };
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  throw new LLMUnavailableError(errors.length ? errors.join("; ") : "No AI provider key configured");
}
