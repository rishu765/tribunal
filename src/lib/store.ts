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

const directory = join(process.cwd(), ".tribunal-runs");
const idPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const validRunId = (id: string) => idPattern.test(id);
const file = (id: string) => join(directory, `${id}.json`);

function database() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key)
    return { url: `${url.replace(/\/$/, "")}/rest/v1/tribunal_runs`, key };
  if (url || key || process.env.VERCEL)
    throw new Error("Persistent run storage is not configured.");
  return null;
}

async function supabase(
  query: string,
  method = "GET",
  body?: unknown,
): Promise<{ record: Run }[]> {
  const db = database();
  if (!db) throw new Error("Database is not configured.");
  const response = await fetch(`${db.url}${query}`, {
    method,
    headers: {
      apikey: db.key,
      Authorization: `Bearer ${db.key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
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
  if (!validRunId(id)) return null;
  if (database())
    return (await supabase(`?id=eq.${id}&select=record`))[0]?.record ?? null;
  try {
    return JSON.parse(await readFile(file(id), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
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
