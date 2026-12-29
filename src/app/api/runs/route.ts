import { NextResponse } from "next/server";
import { chargeSheet, profiles } from "@/lib/contracts";
import { createRun } from "@/lib/orchestrator";
import { persistNewRun } from "@/lib/store";
import { productionModels } from "@/lib/production-models";

export async function POST(request: Request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Submit a valid charge sheet." },
      { status: 400 },
    );
  }
  if (body?.caseId !== chargeSheet.id)
    return NextResponse.json(
      { error: "Choose the available Jon Snow charge sheet." },
      { status: 400 },
    );
  const version = body.version ?? 1;
  if (version !== 1 && version !== 2) {
    return NextResponse.json({ error: "Choose Tribunal version 1 or 2." }, { status: 400 });
  }
  const production = process.env.VERCEL_ENV === "production";
  const assignedModels = production ? productionModels.participants : Object.fromEntries(profiles.map(({ id }) => [
    id, process.env[`OPENROUTER_MODEL_${id.toUpperCase().replace(/-/g, "_")}`] ?? "",
  ]));
  if (version === 2 && (Object.values(assignedModels).some((model) => !model.trim()) ||
      new Set(Object.values(assignedModels).map((model) => model.trim())).size !== 7)) {
    return NextResponse.json({ error: "Version 2 needs seven distinct model IDs configured on the server." }, { status: 503 });
  }
  try {
    const run = createRun(
      chargeSheet,
      production ? productionModels.shared : process.env.OPENROUTER_MODEL?.trim() || "",
      version,
      assignedModels,
    );
    await persistNewRun(run);
    return NextResponse.json(run, { status: 201 });
  } catch {
    return NextResponse.json(
      {
        error:
          "The tribunal run could not be saved. Check server storage configuration.",
      },
      { status: 503 },
    );
  }
}
