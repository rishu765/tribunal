# Coding agent context

## Project purpose

The Tribunal is the individual Agentic Software Engineering course project. It evaluates the justification of a decision using four advocate agents and three philosophically distinct judge agents. The user is responsible for interpreting the three separate verdicts. The first case is TRB-JS-001 (Jon Snow and Daenerys Targaryen).

## Read before working

1. `SPEC.md` is the agreed product and design specification, including the deadlines and acceptance checks.
2. `docs/audit-trail.md` records the engineering decisions, development turns and verification status.
3. `README.md` describes the repository and current milestone.
4. For case and prompt implementation, consult the course asset pack in the parent directory, `The Tribunal_ the Jon Snow case asset pack.docx`. The assignment slides there establish the official Definition of Done.

Follow the actual assignment and latest user instructions. If a necessary change alters a specified behavior, record the reason and update the specification and affected checks together.

## Architecture and conventions

- Use a browser frontend, a server-owned orchestration workflow, an LLM provider and persistent run storage. Follow the implementation decisions in `SPEC.md` and the audit trail. Confirm environment and dependencies before selecting or replacing frameworks.
- Keep the charge sheet and complete course profiles as versioned case/prompt assets. Retain the distinctions and constraints in each source profile, including required concessions and judicial limits.
- Prefer TypeScript for the proposed Next.js implementation, with explicit types and runtime validation at the model response boundary. Use readable names, small cohesive modules, and existing project conventions as they emerge.
- Keep provider configuration and credentials server-side, use environment variables, provide `.env.example` once configuration exists, and keep secrets and generated dependencies out of Git.
- Persist each run's case snapshot, agent outputs and statuses under its own ID. Keep orchestration and validation independent of UI rendering. Handle failed and partial execution explicitly.
- Make changes through normal application entry points. Keep the UI accessible and responsive, and implement the interaction and feedback states specified in `SPEC.md`.

## Invariants for every agent call

- Four advocates execute independently on the identical submitted charge sheet. Each receives its own profile and cannot see any other advocate output.
- Version 1 uses one shared LLM across all seven participants. Version 2 uses seven distinct configured LLMs, with each assignment persisted per run. Both versions share all other behavior and must be accessible in the same app and repository.
- Start judging only when all four advocate responses are structurally valid. Each of the three judges receives the same charge sheet, all four arguments and its own judge profile.
- Judges must never receive other judges' verdicts or reasoning. Never aggregate the verdicts.
- The two permitted verdict values are `JUSTIFIED` and `NOT JUSTIFIED`. Validate all required structured fields, argument counts, reason counts and the advocate closing word limit of 120.
- Use the official evidence rules throughout. Distinguish fact from hypothetical prediction, and evaluate what Jon could reasonably know at the moment he acted.
- Do not substitute an invented default result on provider, schema or execution failure. A failed or incomplete tribunal is made visible.

## Development cycle

1. Intent — identify the requirement and desired outcome.
2. Specification — review or clarify the corresponding checkable behavior.
3. Context — inspect existing implementation, dependencies and this file.
4. Plan — state the intended changes and verification approach before substantial edits.
5. Execution — implement the scoped changes, including relevant failure handling.
6. Verification — run appropriate checks, capture observed outcomes and inspect the normal user flow when applicable. Use deterministic mocked model responses for orchestration and invalid-output checks, and a live integration run for final acceptance.
7. Audit trail — update the development record with decisions, actions, commands/check results, pending items and any relevant commit references. Commit related changes with meaningful messages.

Do not mark a check as passed until it has actually run successfully. A live model's ethical verdict can vary; correctness is determined by the protocol, evidence discipline, output shape and independence.

## Delivery timeline

- Checkpoint — 22 December 2026 at 12:00. Specification, this context file and first commits.
- Final — Tuesday, 29 December 2026 at 23:55. Public repository with audit trail and deployed application satisfying D1–D7, including both versions.

When implementation begins, keep `README.md` current with reproducible local setup, testing and deployment instructions. Record the final deployed URL and end-to-end validation outcome before submission.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
