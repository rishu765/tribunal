// Production uses fixed model IDs. Local and preview runs use environment configuration.
export const productionModels = {
  shared: "qwen/qwen3.7-flash",
  participants: {
    jon: "google/gemma-4-31b-it",
    tyrion: "deepseek/deepseek-v4.1-flash",
    daenerys: "tencent/hy4.1-flash",
    "grey-worm": "nvidia/nemotron-3.5-lightning",
    "judge-a": "qwen/qwen3.7-flash",
    "judge-b": "xiaomi/mimo-v2.6-flash",
    "judge-c": "upstage/solar-mini-4-5",
  },
};

// These fixed chat endpoints accept JSON in prompted text, without JSON mode.
export const promptOnlyJsonModels = new Set([
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
]);

// 24 runs × 7 roles × at most 2 attempts, under the approved $5 budget.
export const productionBudget = {
  runSlots: 24,
  maxPromptBytes: 32_000,
  maxOutputTokens: 5_000,
  maxPrice: { prompt: 0.15, completion: 0.30, request: 0 },
};
