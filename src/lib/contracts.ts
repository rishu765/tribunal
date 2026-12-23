import { z } from "zod";
import caseData from "../data/jon-snow.json";
import profileData from "../data/profiles.json";

const text = z.string().trim().min(1);
const fact = z.object({ claim: text, factual_basis: text }).strict();
const objection = z.object({ objection: text, response: text }).strict();

export const advocateSchema = z
  .object({
    position: text.refine(
      (value) =>
        Array.from(new Intl.Segmenter("en", { granularity: "sentence" }).segment(value)).length === 1,
      "Position must be one sentence",
    ),
    argument: z.array(fact).length(3),
    strongest_counterargument: objection,
    doubt: text,
    closing: text.refine(
      (value) => value.split(/\s+/).length <= 120,
      "Closing exceeds 120 words",
    ),
  })
  .strict();

export const judgeSchema = z
  .object({
    verdict: z.enum(["JUSTIFIED", "NOT JUSTIFIED"]),
    main_principle: text,
    reasons: z.array(fact).min(2),
    strongest_objection: objection,
    doubt: text,
  })
  .strict();

export const chargeSheetSchema = z
  .object({
    id: text,
    version: text,
    title: text,
    source: text,
    defendant: text,
    deceased: text,
    act: text,
    question: text,
    judgmentScope: text,
    allowedVerdicts: z.tuple([
      z.literal("JUSTIFIED"),
      z.literal("NOT JUSTIFIED"),
    ]),
    facts: z.array(text).min(1),
    openQuestions: z.array(text).min(1),
    judgeScope: text,
    evidenceRules: z.array(text).min(1),
  })
  .strict();

export const chargeSheet = chargeSheetSchema.parse(caseData);
export type ChargeSheet = z.infer<typeof chargeSheetSchema>;
export type AdvocateOutput = z.infer<typeof advocateSchema>;
export type JudgeOutput = z.infer<typeof judgeSchema>;

export const profileSchema = z
  .object({
    id: text,
    name: text,
    role: z.enum(["advocate", "judge"]),
    side: z.enum(["Defense", "Prosecution"]).nullable(),
    lens: text,
    instructions: text,
    version: text,
  })
  .strict();
export type Profile = z.infer<typeof profileSchema>;
export const profiles = z.array(profileSchema).parse(profileData);
export const advocates = profiles.filter(
  (profile) => profile.role === "advocate",
);
export const judges = profiles.filter((profile) => profile.role === "judge");

export type RunStatus =
  | "queued"
  | "advocates"
  | "judges"
  | "succeeded"
  | "failed";
export type AgentStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "unavailable";

export type TribunalVersion = 1 | 2;

export type AgentResult = {
  id: string;
  name: string;
  role: Profile["role"];
  side: Profile["side"];
  lens: string;
  profileVersion: string;
  model?: string;
  status: AgentStatus;
  startedAt?: string;
  endedAt?: string;
  error?: string;
  output?: AdvocateOutput | JudgeOutput;
};

export type Run = {
  id: string;
  status: RunStatus;
  charge: ChargeSheet;
  model: string;
  version?: TribunalVersion;
  createdAt: string;
  updatedAt: string;
  deadline?: string;
  error?: string;
  agents: AgentResult[];
};
