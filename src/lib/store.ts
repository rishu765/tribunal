import {
  mkdir,
  open,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { Run } from "./contracts";
import { failRun } from "./orchestrator";
import { productionBudget } from "./production-models";

const directory = join(process.cwd(), ".tribunal-runs");
const idPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const validRunId = (id: string) => idPattern.test(id);
const file = (id: string) => join(directory, `${id}.json`);
const slotPrefix = "00000000-0000-4000-8000-00000000";
const paidSlots = Array.from({ length: productionBudget.runSlots }, (_, i) =>
  `${slotPrefix}${i.toString(16).padStart(4, "0")}`,
);

function database() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key)
    return { url: `${url.replace(/\/$/, "")}/rest/v1/tribunal_runs`, key };
  if (url || key || process.env.VERCEL)
    throw new Error("Persistent run storage is not configured.");
  return null;
}

async function supabase<T = { record: Run }>(
  query: string,
  method = "GET",
  body?: unknown,
  prefer = "return=representation",
): Promise<T[]> {
  const db = database();
  if (!db) throw new Error("Database is not configured.");
  const response = await fetch(`${db.url}${query}`, {
    method,
    headers: {
      apikey: db.key,
      Authorization: `Bearer ${db.key}`,
      "Content-Type": "application/json",
      Prefer: prefer,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok)
    throw new Error("The run database could not complete the request.");
  return response.json();
}

async function writeLocal(run: Run) {
  await mkdir(directory, { recursive: true });
  const temporary = join(directory, `${run.id}.${randomUUID()}.tmp`);
  await writeFile(temporary, JSON.stringify(run), "utf8");
  await rename(temporary, file(run.id));
}

async function readRaw(id: string): Promise<Run | null> {
  if (!validRunId(id) || id.startsWith(slotPrefix)) return null;
  if (database())
    return (await supabase(`?id=eq.${id}&select=record`))[0]?.record ?? null;
  try {
    return JSON.parse(await readFile(file(id), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function reservePaidRun(runId: string): Promise<boolean> {
  const occupied = new Set((await supabase<{ id: string }>(
    `?id=in.(${paidSlots.join(",")})&select=id`,
  )).map(({ id }) => id));
  for (const id of paidSlots) {
    if (occupied.has(id)) continue;
    const reserved = await supabase<{ id: string }>("?on_conflict=id&select=id", "POST", {
      id, status: "succeeded", record: { purpose: "paid-model-budget", runId },
    }, "resolution=ignore-duplicates,return=representation");
    if (reserved.length === 1) return true;
  }
  return false;
}

export async function persistNewRun(run: Run) {
  if (database())
    await supabase("", "POST", { id: run.id, status: run.status, record: run });
  else await writeLocal(run);
}

export async function saveRun(run: Run) {
  if (database()) {
    const changed = await supabase(
      `?id=eq.${run.id}&status=in.(queued,advocates,judges)`,
      "PATCH",
      { status: run.status, record: run },
    );
    if (changed.length !== 1) throw new Error("The run is no longer active.");
  } else {
    const current = await readRaw(run.id);
    if (
      !current ||
      current.status === "failed" ||
      current.status === "succeeded"
    )
      throw new Error("The run is no longer active.");
    await writeLocal(run);
  }
}

export async function getRun(id: string) {
  const run = await readRaw(id);
  if (
    run?.deadline &&
    Date.parse(run.deadline) <= Date.now() &&
    ["advocates", "judges"].includes(run.status)
  ) {
    const failed = failRun(
      run,
      "The run was interrupted before all results could be saved.",
    );
    try {
      await saveRun(failed);
      return failed;
    } catch {
      return readRaw(id);
    }
  }
  return run;
}

export async function claimRun(id: string): Promise<Run | null> {
  const initial = await readRaw(id);
  if (!initial || initial.status !== "queued") return null;
  const claimed: Run = {
    ...initial,
    status: "advocates",
    updatedAt: new Date().toISOString(),
    deadline: new Date(Date.now() + 240_000).toISOString(),
  };
  if (database()) {
    const updated = await supabase(`?id=eq.${id}&status=eq.queued`, "PATCH", {
      status: claimed.status,
      record: claimed,
    });
    return updated.length === 1 ? claimed : null;
  }
  const lock = join(directory, `${id}.lock`);
  let handle;
  try {
    handle = await open(lock, "wx");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return null;
    throw error;
  }
  try {
    if ((await readRaw(id))?.status !== "queued") return null;
    await writeLocal(claimed);
    return claimed;
  } finally {
    await handle.close();
    await unlink(lock);
  }
}
