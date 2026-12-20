# Engineering audit trail

Record each development turn when the work occurs. Include its date, intent, requirements, context, plan, execution, observed verification and follow-up. Add a commit reference when useful. Keep failed checks and their corrections visible.

## 20 December 2026 — Checkpoint foundation

**Intent.** Establish a shared specification and engineering context before implementing the Tribunal.

**Specification and context.** Reviewed the supplied Jon Snow case asset pack and the 25-slide Session 4 deck, including speaker notes. Extracted the six official Definition of Done requirements, the checkpoint and final deadlines, independent agent workflow, evidence rules, response fields and four required design specification elements.

**Plan.** Create an isolated project directory, write the product specification and coding-agent context, add a repository introduction and this audit trail, then initialize Git and make initial commits.

**Decisions.** Use the Jon Snow charge sheet as the first supported case. Keep the four advocates and three judges in independent model contexts, store structured outputs per run, validate all required fields, and render actual failure states. The initial technical proposal is Next.js with TypeScript, OpenRouter, persistent PostgreSQL/Supabase storage and Vercel. This proposal is an engineering choice subject to runtime and provider checks. The course specifies the behavior and web deployment rather than a compulsory framework.

**Execution.** Drafted `SPEC.md`, `AGENTS.md`, `README.md`, `.gitignore` and this audit trail. The specification includes all six acceptance requirements, the evidence limits and both agent output contracts, and spells out UI flow, hierarchy, interaction and feedback. The context file establishes the seven-stage engineering cycle and the model-call invariants.

**Verification.** Cross-checked the written requirements against slide 8, the workflow in slides 3 and 7, the design specification in slide 21 and the asset pack's advocate and judge formats. Application-level checks D1–D6 are pending the implementation and deployment.

**Next turn.** Confirm the runtime and provider setup, establish the executable application, and implement the case and profile assets, structured validation and isolated agent workflow. Checkpoint repository creation is recorded in Git history.
