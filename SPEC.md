# The Tribunal — software and design specification

Version 0.1 — 20 December 2026

## 1. Intent and scope

Build a deployed web application that helps a user examine the moral and political justification of a decision. Four independent advocate agents argue two sides, and three independent judge agents evaluate the same evidence and arguments using different philosophical frameworks. The user reads their separate verdicts and remains responsible for the final judgment.

The first supported case is TRB-JS-001, Jon Snow's intentional killing of Daenerys Targaryen in the HBO television series Game of Thrones (through Season 8, Episode 6). The official charge sheet and seven profiles supplied by the course are the authoritative case assets. The initial product supports submitting the supplied structured charge sheet, reviewing its contents, running the tribunal, and viewing and retaining its results. The schema should accommodate case packages with corresponding advocate and judge profiles when additional cases are introduced. General case authoring and profile creation are outside the checkpoint scope.

### Course milestones

| Milestone | Deadline | Required material |
|---|---|---|
| Checkpoint | 22 December 2026, 12:00 | Specification, context file, and Git repository with initial commits |
| Final | Tuesday, 29 December 2026, 23:55 | Public repository containing the audit trail and a deployed application with both Tribunal versions |

### Instructor clarification — two versions

Both versions must be available in the same web application and repository. In Version 1, all seven participants use the same configured LLM. In Version 2, each participant uses a different configured LLM, with seven distinct model IDs and no substitution or fallback to a shared model. Both versions use the identical charge sheet, seven profiles, prompts, workflow, validation, response formats, and independent verdict presentation. The user selects the version before convening; each saved run records its version and per-participant model assignment. Missing or duplicate Version 2 model assignments yield a clear configuration error. Legacy saved runs are interpreted as Version 1. Verify both versions independently and inspect recorded model assignments in successful live runs.

## 2. Case and evidence requirements

The charge sheet must include case ID, evidence source and cutoff, defendant, deceased or affected party, description of the act, precise question, judgment scope, permitted verdicts, agreed factual record, open questions, and rules for using evidence. The Jon Snow charge sheet includes uncertainty about urgency, necessity, authority, motive, proportion, and responsibility. The user can review the charge sheet and submit it for evaluation. The initial case is selectable and preloaded so users can run it without copying source text manually.

All seven agents must use the agreed facts and HBO series events as their only factual authorities. They assess what Jon reasonably knew at the time. Future events and alternative courses of action are hypotheses and must be labeled as such, with supporting facts identified. Later events, novels, fan theories, interviews, and real-world criminal law are excluded. Prior achievements and later atrocities both remain relevant. An advocate's assertion qualifies as evidence only to the extent supported by the allowed record or series.

The moral question is whether the specific killing was justified under the circumstances, rather than a general assessment of Daenerys's character.

## 3. Agent responsibilities

| Agent ID | Role | Required perspective |
|---|---|---|
| jon | Defense | Duty, protection and the killing as a last resort |
| tyrion | Defense | Foreseeable harm, political feasibility, alternatives and consequences |
| daenerys | Prosecution | Unauthorized execution, uncertainty, betrayal and absence of public process |
| grey-worm | Prosecution | Necessity, discipline, loyalty, accountability and authority |
| judge-a | Duty and Right | Principles from Kant's Groundwork, Metaphysics of Morals and Perpetual Peace |
| judge-b | Harm and Liberty | Principles from Mill's Utilitarianism, On Liberty and Considerations on Representative Government |
| judge-c | Power and Responsibility | Principles from Arendt's The Human Condition, On Violence and Eichmann in Jerusalem |

Use the complete course-supplied profiles, including concessions, blind spots, tone, restrictions, judge questions and limits. The judge agents apply the supplied interpretations of the thinkers' work without impersonating the thinkers or attributing a verdict to them. The agents may share an underlying LLM provider but must have separate instruction and conversation contexts.

## 4. Functional requirements and workflow

1. Show the case and allow its structured submission. Reject missing required fields or invalid input with a clear correction message before starting model calls.
2. Allocate a unique run ID and retain the submitted case snapshot, profile versions, timestamps and execution state for that run.
3. Invoke four advocates independently. Each receives its complete profile, the identical submitted case snapshot, shared evidence rules and advocate schema. No advocate receives another advocate's response.
4. Validate and store each advocate response. Advance to judging only once all four arguments pass structural validation.
5. Invoke three independent judges. Each receives its full judge profile, the same charge sheet, all four validated advocate arguments and the judge schema. The backend must never include a judge's ruling in another judge's request.
6. Validate and store each judgment. Render the three validated judgments as separate cards in the fixed A, B, C order. There is no aggregate, majority vote or system-selected ruling.
7. Show current run status and the status of each agent. A failed agent or interrupted/incomplete run has a visible failure or incomplete state. Display any valid partial responses with their status, but mark the tribunal incomplete and do not fabricate a missing verdict. Offer a fresh run after a failure.
8. Persist execution information and validated outputs for later retrieval. Reopening a completed run should display its stored results without new model calls. Repeated submissions create distinct runs, and responses cannot cross run boundaries.

```mermaid
flowchart TD
  CASE[Submitted charge sheet] --> JON[Jon]
  CASE --> TYR[Tyrion]
  CASE --> DAE[Daenerys]
  CASE --> GW[Grey Worm]
  JON --> VALID[Validate all four arguments]
  TYR --> VALID
  DAE --> VALID
  GW --> VALID
  VALID --> A[Judge A]
  VALID --> B[Judge B]
  VALID --> C[Judge C]
  A --> RESULTS[Three independent verdicts]
  B --> RESULTS
  C --> RESULTS
  RESULTS --> USER[User evaluates reasoning]
```

Independent calls within a stage can run concurrently. The backend enforces the barrier between advocacy and judging.

## 5. Output contracts

Use structured model responses parsed into the following fields. Keys define the intended data contract. An implementation may extend it with operational metadata outside the agent-produced response.

### Advocate

| Field | Validation and meaning |
|---|---|
| `position` | Nonempty one-sentence position and justification |
| `argument` | Exactly three points, each with a claim and a fact-based reference |
| `strongest_counterargument` | Nonempty objection and response that fairly address the opposing case |
| `doubt` | Nonempty statement of one uncertain fact or hypothetical scenario that could affect the outcome |
| `closing` | Nonempty closing argument, no more than 120 words |

### Judge

| Field | Validation and meaning |
|---|---|
| `verdict` | Exactly `JUSTIFIED` or `NOT JUSTIFIED` |
| `main_principle` | Nonempty principle grounded in the judge's profile |
| `reasons` | At least two reasons, each with a claim and factual basis |
| `strongest_objection` | Nonempty strongest objection and response |
| `doubt` | Nonempty assumption that would most likely reverse the verdict if false |

Schema checks establish structure, required fields, lengths and permitted values. Evidence grounding, fair counterarguments, independence of reasoning and faithful philosophical interpretation require review of representative generated outputs. An invalid response cannot be treated as a verdict. Provider errors, timeouts and parsing failures must propagate to the visible run state.

## 6. User interface specification

### User flow

1. Open the application and encounter the case question, charge sheet and a clear action to convene the tribunal.
2. Review the case and submit it. If validation fails, identify the relevant fields and allow correction.
3. View progress as the four advocates run, followed by the three judges. Show which step is active and whether each agent is queued, running, succeeded or failed.
4. Open results, read the four arguments, compare the three verdicts side by side, and inspect each judge's principle, reasons, objection and doubt.
5. Return to the charge sheet or open the retained results using the run identifier. If execution fails, explain the failure and provide an action to begin a new run.

### Information hierarchy

- The case question and current action lead the submission view; source and evidence rules remain available beside or below the facts.
- During execution, the high-level stage and agent status are most prominent.
- In results, the three distinct verdicts and their associated judge identities are immediately visible, in a consistent A/B/C arrangement on desktop. Reasons, objections and doubts follow each verdict. The four advocate arguments stay accessible for comparison.
- On narrow screens, the three cards reflow in sequence with their full content and labels preserved.

### Interaction model

Use one primary submission action, clearly labeled fields, accessible controls, and a run identifier for result access. Disable duplicate submission while the same action is pending. Avoid controls for simulated voting, aggregation or overriding an agent verdict. Keep keyboard navigation, readable contrast and responsive spacing consistent.

### Feedback states

| State | Visible behavior |
|---|---|
| Ready | Valid charge sheet and enabled run action |
| Invalid input | Identify invalid or missing fields and how to correct them |
| Running | Show current stage and each agent's status; indicate the run is pending |
| Succeeded | All seven valid outputs exist; show the three separate verdict cards |
| Failed/incomplete | Name the affected agent or stage where known, retain valid results as partial, mark missing judgments unavailable, offer a fresh run |
| Missing run | Explain that the requested run is unavailable and offer navigation back to the case |

A provider failure, invalid response or missing result must always be distinguishable from a legitimate judgment. Success is declared only after every required output is validated and stored.

## 7. Technical architecture

The frontend renders the case, progress and results. The backend owns the orchestration, prompts, model calls, validation and persistence. The database stores the charge sheet snapshot, run state, per-agent state, validated output and execution metadata. The LLM provider supplies model inference. Provider credentials stay on the server and are configured through environment variables. Model IDs are configuration rather than hard-coded into UI logic.

Proposed implementation choices for the short project timeline are Next.js with TypeScript, OpenRouter for inference, PostgreSQL or Supabase for persistent runs, and Vercel for web deployment. Confirm runtime and provider availability in the implementation turn. Record any changed choices and rationale in the audit trail. The course requires a deployed web application and public repository, leaving the framework choices open.

Keep prompts versioned in the repository. Log identifiers, timings, model configuration, tool errors and validation outcomes while excluding credentials. The public repository must contain environment setup instructions and an example configuration without secrets.

## 8. Definition of Done and verification plan

| ID | Official requirement | Observable acceptance check |
|---|---|---|
| D1 | User submits a charge sheet in agreed format | Submit TRB-JS-001 through the deployed UI; missing required fields are rejected; run retains the submitted case snapshot. |
| D2 | Four advocates and three judges run separately; judges are isolated | Inspect orchestrator and mocked call capture; exactly four advocate roles receive the same case with no other response, then three judge roles receive the case and all four arguments, with no judge ruling in any judge request. |
| D3 | Each response follows required format | Exercise valid and invalid structured responses; assert three advocate points, closing ≤120 words, verdict enum, at least two judge reasons, and all required fields. Review representative outputs against the full profiles and evidence rules. |
| D4 | Show three separate verdicts side by side | Run a fixture with conflicting verdicts; verify A, B and C identities and all reasoning remain visible, without an aggregate result. Inspect desktop and mobile layout. |
| D5 | Failed run is displayed as failure | Simulate provider/validation failures and missing records; confirm an incomplete state is visible, missing verdict remains unavailable, and fresh run works. An advocate failure prevents judging. |
| D6 | Public repository with audit trail and deployed app | Visit the public repository and deployed URL, inspect checkpoint files and audit entries, and complete an end-to-end live case run. |
| D7 | Both model configurations | Execute both versions using identical case and prompt inputs; verify one shared model in Version 1 and seven distinct models in Version 2. Verify invalid Version 2 assignments are rejected and each run retains its version and assignments. |

Additional verification covers retrieving saved runs, keeping concurrent runs isolated, and checking that secrets are absent from committed files. Record commands, actual observations, any nonpassing checks and corrective work in the audit trail. The software and deployment acceptance checks are scheduled for implementation and final submission.

## 9. References

- *Session 4: the Tribunal, agentic workflow, design and documentation*, slides 3–9 and 10–24, with speaker notes, 17 December 2026 (course material).
- *The Tribunal: the Jon Snow case asset pack*, case TRB-JS-001, version 1.0 (course material).

Both original course files remain in the parent project directory.
