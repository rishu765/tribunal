// The public deployment uses fixed free-tier IDs. Local and preview runs use environment configuration.
export const productionModels = {
  shared: "particle-ai/particle-1:free",
  participants: {
    jon: "liquid/lfm-3-1.7b:free",
    tyrion: "nvidia/nemotron-3.5-lightning:free",
    daenerys: "particle-ai/particle-1:free",
    "grey-worm": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    "judge-a": "prime-intellect/intellect-4:free",
    "judge-b": "z-ai/glm-5.3:free",
    "judge-c": "nvidia/nemotron-3-ultra-550b-a55b:free",
  },
};

// These fixed chat endpoints accept JSON in prompted text, without JSON mode.
export const promptOnlyJsonModels = new Set([
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
]);
