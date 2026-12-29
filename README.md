# The Tribunal

An individual project for Plaksha University's Agentic Software Engineering course. The application evaluates the moral and political justification of a decision using four advocates and three independent philosophical judges. Each judge returns their own reasoned verdict. The first case examines Jon Snow's killing of Daenerys Targaryen in Game of Thrones.

## Project files

- [SPEC.md](SPEC.md) — product and design specification, workflow, response contracts and acceptance criteria.
- [AGENTS.md](AGENTS.md) — engineering context and instructions for coding agents.
- [Audit trail](docs/audit-trail.md) — dated decisions, development and verification record.
- [Case data](src/data/jon-snow.json) — structured version of the supplied charge sheet.
- [Agent profiles](src/data/profiles.json) — the four advocates and three judges based on the supplied course assets.

## Milestones

| Deadline | Deliverable |
|---|---|
| 22 December 2026, 12:00 | Specification, context file, repository with first commits |
| Tuesday, 29 December 2026, 23:55 | Public repository and deployed application containing both Tribunal versions |

## Current status

The checkpoint foundation is committed and a first web application implementation is underway. The current application includes the supplied case, a responsive interface, isolated two-stage agent orchestration, structured response validation and run persistence. Local development can store runs on disk. Hosted deployments require the configured Supabase database.

## Run locally

Use Node.js 20.9 or newer with npm. In the repository directory:

```powershell
npm ci
Copy-Item .env.example .env.local
```

Open `.env.local` and enter your OpenRouter API key and the ID of a model available to the account that supports JSON-mode output. Keep `.env.local` private. For a local run, leave the Supabase fields blank to use the ignored `.tribunal-runs` storage directory.

For local and preview Version 1 runs, set `OPENROUTER_MODEL` to the shared model ID. For Version 2, populate the seven participant-specific `OPENROUTER_MODEL_*` variables listed in `.env.example` with distinct model IDs. Vercel production uses the fixed model assignments and paid-run budget in [production-models.ts](src/lib/production-models.ts). The case page provides a version selector, and stored runs identify both the version and each participant's model. Both versions use the same case, prompts, orchestration, validation and presentation.

```powershell
npm run dev
```

Visit `http://localhost:3000` and convene the tribunal. Each run has a shareable result URL with an opaque ID. Reopening a completed run reads its stored data. An unconfigured provider produces a visible failed run.

## Verification

```powershell
npm run typecheck
npm test
npm run build
```

The tests use deterministic responses to exercise independent agent inputs, both stages, conflicting verdicts, invalid response handling, and distinct concurrent runs. Real model quality and evidence grounding require separate review with configured provider credentials.

## Hosted storage and deployment

**Production application:** [tribunal-sand.vercel.app](https://tribunal-sand.vercel.app/)

Both versions are deployed and verified with live model responses stored in Supabase. Each example below contains four advocate submissions and three separate judgments.

- [Completed Version 1 run · one shared model](https://tribunal-sand.vercel.app/?run=fa8cfefe-1c51-44bf-b06e-9ea575e61700)
- [Completed Version 2 run · seven distinct models](https://tribunal-sand.vercel.app/?run=dfac08c2-d092-4b9e-a607-60c68828c48b)

Create a Supabase project and execute [supabase/schema.sql](supabase/schema.sql) in its SQL editor. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as server-side environment variables. Row level security leaves the table inaccessible to the anonymous browser role. The server accesses it with the service role.

To reproduce the deployment, link the repository to Vercel and configure the variables from `.env.example`. The API executes the independent agent calls on the server, so provider credentials stay outside the browser and repository.

The original case asset pack and Session 4 slides are in the parent coursework folder.
