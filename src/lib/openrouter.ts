import type { ModelCall } from "./orchestrator";

export function openRouterCall(model: string): ModelCall {
  return async ({ system, user, model: assignedModel }) => {
    const selectedModel = assignedModel ?? model;
    const key = process.env.OPENROUTER_API_KEY;
    if (!key || !selectedModel)
      throw new Error("OpenRouter is not configured on the server.");
    if (selectedModel === "openrouter/free" || selectedModel === "openrouter/auto") {
      throw new Error("Choose a fixed LLM ID rather than an automatic model router.");
    }
    let response: Response;
    try {
      response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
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
          response_format: { type: "json_object" },
          temperature: 0.4,
          max_tokens: 3000,
        }),
        signal: AbortSignal.timeout(75_000),
      });
    } catch {
      throw new Error(
        "The model provider could not be reached or the request timed out.",
      );
    }
    if (!response.ok)
      throw new Error(`The model provider returned HTTP ${response.status}.`);
    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== "string")
      throw new Error("The model provider returned no response.");
    try {
      return JSON.parse(content);
    } catch {
      throw new Error("The model returned invalid JSON.");
    }
  };
}
