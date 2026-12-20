import { NextResponse } from "next/server";
import { chargeSheet } from "@/lib/contracts";
import { createRun } from "@/lib/orchestrator";
import { persistNewRun } from "@/lib/store";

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
  try {
    const run = createRun(
      chargeSheet,
      process.env.OPENROUTER_MODEL?.trim() || "",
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
