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

## 20 December 2026 — Repository publication and first application implementation

**Intent.** Publish the checkpoint repository and develop a working first slice following the specification. The user authorized making the GitHub repository public and pushing the initial commits.

**Specification and context.** Re-read `SPEC.md`, the agent context and course content. Implement D1–D5 through a canonical case submission, separate model calls, schema validation, three separate result cards and explicit failed/incomplete states. D6 also requires a deployed application and a final live verification run.

**Plan.** Publish `main`, establish the Next.js workspace, version the canonical charge sheet and all seven profiles, implement a provider adapter and orchestration, persist run records, build the case/results interface, then check the implementation and push the resulting source changes.

**Execution.** Created the public GitHub repository at [rishu765/tribunal](https://github.com/rishu765/tribunal) and pushed the original two checkpoint commits (`ba968c3`, `c334a54`). Added the Next.js and TypeScript application structure, structured source assets, seven role-specific prompts, provider calls and Zod response contracts. Implemented independent concurrent stages with a validation barrier, serialized status persistence, per-run IDs and a conditional execution claim. Added local file persistence for development and a Supabase schema and REST adapter for hosted runs. Built the charge sheet interface, agent status view, independent judge cards and expandable advocate arguments; included failure and historical run retrieval. Documented environment setup in the README and `.env.example`.

**Decisions.** Retained the proposed Next.js/TypeScript and OpenRouter architecture. Used Zod to validate model outputs and a JSON-mode provider request. Added local file storage to permit development without a cloud database, while a hosted deployment requires Supabase configuration. Supported the canonical course case as the first package. The model identifier is server configuration, and missing provider configuration results in a clearly failed tribunal. No real API keys or cloud credentials were supplied during this turn.

**Verification.** `npm run typecheck` passed. Six deterministic workflow tests passed, exercising source assets, call isolation, conflicting judgments, advocacy failure, judge failure, schema constraints (including one-sentence position and 120-word closing) and concurrent run separation. The Next.js production build passed. The initial sandboxed test runner encountered a worker-spawn restriction; the same tests ran successfully with permitted subprocess access. The first HTTP smoke script failed because its PowerShell response variable conflicted with a read-only system variable; the web server itself started normally. Corrected the test script and confirmed five local HTTP checks against the production build: the case page returned 200, invalid submissions returned 400, an unconfigured provider returned four failed advocates and three unavailable judges, the incomplete run persisted and could be retrieved, and an unknown run returned 404. No synthetic verdict appeared in the failure result.

**Pending final verification.** Configure OpenRouter and Supabase, run all seven agents live, review evidence adherence and philosophical fidelity, visually inspect the deployed interface on desktop and mobile, and deploy the public repository. The simulated test responses establish orchestration and output validation behavior. They do not establish the quality of live model judgments.

## Instructor clarification — two versions (23 December 2026)

**Intent and plan.** Incorporate the instructor's revised deadline of Tuesday, 29 December at 23:55 and the requirement to offer two versions in one repository and app. Keep the same case, prompt profiles, orchestration and output contracts. Select the version at submission, resolve the model assignments on the server, persist them with the run, and display them alongside the agent statuses.

**Execution.** Added Version 1 shared-model routing and Version 2 distinct participant-specific routing, environment variables, configuration validation and version selection. Saved historical records without version metadata remain readable as Version 1. Revised the specification and context file and documented setup. The My Program page on the course website requires student sign-in, so the updated asset pack has not been compared against the existing source assets. The instructor's clarification supplied by the student is incorporated.

**Verification.** TypeScript, eight deterministic tests, and the production build passed. The new tests compare the actual request payloads across both versions and assert the expected model assignment for every role. Missing and duplicate Version 2 assignments are rejected. No OpenRouter key was supplied, so live inference, fixed model availability, hosted storage and deployment remain pending.

## 24 December 2026 — Hosted storage and production deployment

**Intent and plan.** Connect the existing application and repository to a managed PostgreSQL database and deploy both Tribunal versions on a public Vercel domain. Verify the persisted run workflow and database permission boundaries before live inference is enabled.

**Execution.** The student provided the revised asset pack. A paragraph-level comparison against the original identified exactly one added requirement: the two versions already implemented. Created the `tribunal` Supabase project on the Free plan and applied `supabase/schema.sql`. Configured the Vercel Hobby project `tribunal` using the existing public GitHub repository and the `main` branch. Stored `SUPABASE_URL` and the authorized service-role credential in sensitive server-side production and preview environment variables. No credentials are included in the repository. Production deployment of commit `1164daa` completed successfully at [tribunal-sand.vercel.app](https://tribunal-sand.vercel.app/).

**Verification.** The Supabase query confirmed that row-level security is enabled, the service role can read, insert and update runs, and the anonymous role cannot read the table. Vercel reported the deployment ready. The production home page displayed the canonical charge sheet and both version selectors. Submitting Version 1 created a persisted run and correctly displayed four failed advocates and three unavailable judges because OpenRouter was unconfigured. Refreshing the run URL retrieved the same persisted state, including three unavailable judgments. Selecting Version 2 without model assignments returned its explicit seven-model configuration error. No fabricated verdict was presented.

**Remaining.** Configure a valid OpenRouter key and fixed model IDs, verify actual outputs for both versions, and complete the final acceptance review. Deadline remains 29 December 2026 at 23:55.

## OpenRouter production configuration and acceptance testing

Configured fixed free-tier chat models in the production environment. Version 1 assigns `google/gemma-4-31b-it:free` to all roles. Version 2 assigns `google/gemma-4-26b-a4b-it:free`, `recursive/flint-v1.1:free`, `particle-ai/particle-1:free`, and `nvidia/nemotron-3.5-super-vl:free` to the four advocates in order. It assigns `prime-intellect/intellect-4:free`, `z-ai/glm-5.3:free`, and `google/gemma-4-31b-it:free` to Judges A, B and C respectively.

The first production tests confirmed one shared model in Version 1 and seven distinct assignments in Version 2. OpenRouter returned HTTP 401 for all eight advocate requests. Both runs reported the failure and left all three judgments unavailable. The student replaced the production secret directly in Vercel. A fresh production build is required to pick up the replacement before retesting.

**29 December 2026 verification.** Vercel successfully deployed `449dc03` with the replacement secret. The production case page returned HTTP 200, while invalid case and version submissions returned 400 and an unknown run returned 404. The eight automated tests, TypeScript check and production build passed locally. Version 1 used one shared model and received HTTP 429 from OpenRouter for all four advocates. Version 2 used seven distinct assignments. Particle returned a valid three-point argument, Gemma returned HTTP 429, Flint timed out, and Nemotron returned no content. Both runs remained incomplete with judges unavailable, as required when advocacy fails. Fetching each saved run and requesting execution again preserved its status and timestamp without running it twice. A complete live run with three validated judgments remains outstanding for each version.

**29 December 2026 recovery.** Replacement free models still returned rate limits, timeouts or empty responses during concurrent and sequential tests. The student authorized low-cost models and a maximum of $5. The production app now reserves one of 24 paid-run slots atomically in Supabase, hides reservation rows from the run API, limits prompt and completion size, filters providers by price, and permits at most one additional attempt per role. Paid requests use fixed models without model substitution. The instructor-provided OpenRouter key remains in Vercel. The limit applies to this app's production requests independently of other apps using that key.

**Production evidence.** Deployment `d697dd5` completed successful live runs for [Version 1](https://tribunal-sand.vercel.app/?run=3bd71a89-fd1a-40c7-a0ff-ae65cb148f5d) and [Version 2](https://tribunal-sand.vercel.app/?run=492d179d-84c3-43b3-9710-7d42002e82ef). Each persisted four three-point arguments and three separate validated judgments. The runs recorded one and seven distinct models, respectively. An initial paid attempt exposed malformed or empty model output. The adapter now retries that response once within its existing deadline using the same model. Review of the saved reasoning found a hindsight reference, so the shared prompt was tightened to explicitly exclude any events after the stabbing and to distinguish inferences from agreed facts.
