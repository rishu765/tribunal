import assert from "node:assert/strict";
import { test } from "node:test";
import {
  advocateSchema,
  chargeSheet,
  judgeSchema,
  profiles,
} from "../src/lib/contracts";
import {
  createRun,
  executeTribunal,
  type ModelRequest,
} from "../src/lib/orchestrator";

const fact = {
  claim: "The city had surrendered",
  factual_basis: chargeSheet.facts[1],
};
const objection = {
  objection: "The future was uncertain.",
  response: "Consider the known actions and explicitly label predictions.",
};
const advocate = {
  position: "The killing may be justified to prevent mass harm.",
  argument: [fact, fact, fact],
  strongest_counterargument: objection,
  doubt: "Could restraint have worked?",
  closing: "The judges must weigh the available evidence.",
};
const judgment = {
  verdict: "JUSTIFIED",
  main_principle: "Harm prevention",
  reasons: [fact, fact],
  strongest_objection: objection,
  doubt: "Whether an alternative would work.",
} as const;

test("case assets contain the seven separate profiles and full agreed record", () => {
  assert.equal(chargeSheet.facts.length, 8);
  assert.equal(chargeSheet.openQuestions.length, 6);
  assert.equal(profiles.length, 7);
  assert.equal(new Set(profiles.map((profile) => profile.id)).size, 7);
});

test("isolates the seven agent contexts and retains conflicting verdicts", async () => {
  const calls: ModelRequest[] = [];
  const snapshots: string[] = [];
  const result = await executeTribunal(
    createRun(chargeSheet, "mock"),
    async (request) => {
      calls.push(request);
      if (request.agent.role === "advocate") return advocate;
      return {
        ...judgment,
        verdict: request.agent.id === "judge-a" ? "NOT JUSTIFIED" : "JUSTIFIED",
      };
    },
    async (run) => {
      snapshots.push(run.status);
    },
  );
  assert.equal(result.status, "succeeded");
  assert.equal(snapshots.at(-1), "succeeded");
  assert.equal(calls.length, 7);
  for (const request of calls.slice(0, 4)) {
    assert.equal(request.agent.role, "advocate");
    assert.deepEqual(JSON.parse(request.user), { charge: chargeSheet });
  }
  for (const request of calls.slice(4)) {
    assert.equal(request.agent.role, "judge");
    const input = JSON.parse(request.user);
    assert.deepEqual(input.charge, chargeSheet);
    assert.deepEqual(
      input.arguments.map((item: { advocate: string }) => item.advocate),
      ["jon", "tyrion", "daenerys", "grey-worm"],
    );
    assert.equal(Object.keys(input).length, 2);
    assert.equal(request.user.includes('"verdict":'), false);
  }
  assert.deepEqual(
    result.agents
      .filter((agent) => agent.role === "judge")
      .map((agent) => judgeSchema.parse(agent.output).verdict),
    ["NOT JUSTIFIED", "JUSTIFIED", "JUSTIFIED"],
  );
});

test("invalid advocate blocks judging and preserves successful partial arguments", async () => {
  const calls: string[] = [];
  const run = await executeTribunal(
    createRun(chargeSheet, "mock"),
    async (request) => {
      calls.push(request.agent.id);
      return request.agent.id === "jon"
        ? { ...advocate, argument: [] }
        : advocate;
    },
    async () => {},
  );
  assert.equal(run.status, "failed");
  assert.equal(calls.length, 4);
  assert.equal(
    run.agents.find((agent) => agent.id === "jon")?.status,
    "failed",
  );
  assert.equal(
    run.agents.filter(
      (agent) => agent.role === "advocate" && agent.status === "succeeded",
    ).length,
    3,
  );
  assert(
    run.agents
      .filter((agent) => agent.role === "judge")
      .every((agent) => agent.status === "unavailable" && !agent.output),
  );
});

test("failed judge does not become a verdict; valid judgments remain independent", async () => {
  const run = await executeTribunal(
    createRun(chargeSheet, "mock"),
    async (request) => {
      if (request.agent.role === "advocate") return advocate;
      if (request.agent.id === "judge-b")
        throw new Error("Provider unavailable");
      return judgment;
    },
    async () => {},
  );
  assert.equal(run.status, "failed");
  assert.equal(
    run.agents.find((agent) => agent.id === "judge-b")?.output,
    undefined,
  );
  assert.equal(
    run.agents.filter(
      (agent) => agent.role === "judge" && agent.status === "succeeded",
    ).length,
    2,
  );
});

test("response schemas enforce structural constraints and limits", () => {
  assert.equal(advocateSchema.safeParse(advocate).success, true);
  assert.equal(
    advocateSchema.safeParse({ ...advocate, position: "First sentence. Second sentence." }).success,
    false,
  );
  assert.equal(
    advocateSchema.safeParse({ ...advocate, closing: "word ".repeat(121) })
      .success,
    false,
  );
  assert.equal(
    advocateSchema.safeParse({ ...advocate, argument: [fact] }).success,
    false,
  );
  assert.equal(judgeSchema.safeParse(judgment).success, true);
  assert.equal(
    judgeSchema.safeParse({ ...judgment, reasons: [fact] }).success,
    false,
  );
  assert.equal(
    judgeSchema.safeParse({ ...judgment, verdict: "UNDECIDED" }).success,
    false,
  );
});

test("simultaneous tribunals retain distinct run IDs, models and snapshots", async () => {
  const [first, second] = await Promise.all(
    ["first", "second"].map((model) =>
      executeTribunal(
        createRun(chargeSheet, model),
        async (request) =>
          request.agent.role === "advocate"
            ? { ...advocate, doubt: model }
            : { ...judgment, doubt: model },
        async () => {},
      ),
    ),
  );
  assert.notEqual(first.id, second.id);
  assert(first.agents.every((agent) => agent.output?.doubt === "first"));
  assert(second.agents.every((agent) => agent.output?.doubt === "second"));
});
