import type { ModelCall } from "./orchestrator";
import { advocateSchema, judgeSchema } from "./contracts";
import { productionBudget, promptOnlyJsonModels } from "./production-models";
import { setTimeout as delay } from "node:timers/promises";

const reasoningEffort = new Map([
  ["particle-ai/particle-1:free", "none"],
  ["prime-intellect/intellect-4:free", "low"],
  ["z-ai/glm-5.3:free", "low"],
  ["nvidia/nemotron-3-ultra-550b-a55b:free", "none"],
  ["deepseek/deepseek-v4.1-flash", "none"],
  ["tencent/hy4.1-flash", "none"],
]);

function retryDelay(response: Response) {
  const after = response.headers.get("retry-after");
  if (!after) return 5_000;
  const seconds = Number(after);
  return Number.isFinite(seconds) ? seconds * 1_000 : Math.max(0, Date.parse(after) - Date.now());
}

export function openRouterCall(model: string): ModelCall {
  return async ({ agent, system, user, model: assignedModel }) => {
    const selectedModel = assignedModel ?? model;
    const key = process.env.OPENROUTER_API_KEY?.trim();
    if (!key || !selectedModel)
      throw new Error("OpenRouter is not configured on the server.");
    if (selectedModel === "openrouter/free" || selectedModel === "openrouter/auto") {
      throw new Error("Choose a fixed LLM ID rather than an automatic model router.");
    }
    const signal = AbortSignal.timeout(105_000);
    const effort = reasoningEffort.get(selectedModel);
    const limited = process.env.VERCEL_ENV === "production";
    if (limited && Buffer.byteLength(system + user, "utf8") > productionBudget.maxPromptBytes) {
      throw new Error("The model prompt exceeds the production request limit.");
    }
    const schema = agent.role === "advocate" ? advocateSchema : judgeSchema;
    const reasoning = selectedModel === "qwen/qwen3.7-flash" ? { enabled: false } : effort ? { effort } : undefined;
    try {
      const request = (temperature: number) => fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          ...(promptOnlyJsonModels.has(selectedModel) ? {} : { response_format: { type: "json_object" } }),
          ...(reasoning ? { reasoning } : {}),
          temperature,
          max_tokens: productionBudget.maxOutputTokens,
          ...(limited ? { provider: { max_price: productionBudget.maxPrice } } : {}),
        }),
        signal,
      });
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await request(attempt === 0 ? 0.4 : 0);
        if (!response.ok) {
          if (attempt === 0 && [429, 502, 503, 504].includes(response.status)) {
            const wait = retryDelay(response);
            const detail = await response.json().catch(() => undefined);
            const message = String(detail?.error?.message ?? "");
            if (/free-models-per-day|daily (?:rate|request|usage) limit/i.test(message)) {
              throw new Error("OpenRouter's daily free-model request limit was reached.");
            }
            if (Number.isFinite(wait) && wait <= 25_000) {
              await delay(Math.max(wait, 2_000) + Math.random() * 2_000, undefined, { signal });
              continue;
            }
          }
          throw new Error(`The model provider returned HTTP ${response.status}.`);
        }
        const payload = await response.json();
        const content = payload.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) {
          const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(content.trim());
          let decoded: unknown;
          try { decoded = JSON.parse(fenced?.[1] ?? content); } catch { /* Try once more. */ }
          const validated = schema.safeParse(decoded);
          if (validated.success) return validated.data;
        }
      }
    } catch (error) {
      if (error instanceof Error && /^The model provider returned HTTP |^OpenRouter's daily/.test(error.message)) throw error;
      throw new Error(
        "The model provider could not be reached or the request timed out.",
      );
    }
    throw new Error("The model did not return a valid structured response after two attempts.");
  };
}
