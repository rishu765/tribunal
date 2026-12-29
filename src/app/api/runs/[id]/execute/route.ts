import { NextResponse } from "next/server";
import { executeTribunal, failRun } from "@/lib/orchestrator";
import { openRouterCall } from "@/lib/openrouter";
import { claimRun, getRun, reservePaidRun, saveRun } from "@/lib/store";

export const maxDuration = 240;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const run = await claimRun(id);
    if (!run) {
      const existing = await getRun(id);
      return NextResponse.json(
        existing ?? { error: "This tribunal run is unavailable." },
        { status: existing ? 200 : 404 },
      );
    }
    try {
      if (process.env.VERCEL_ENV === "production" &&
          run.agents.some(({ model }) => model && !model.endsWith(":free")) &&
          !(await reservePaidRun(run.id))) {
        const failed = failRun(run, "The production model budget has been reached.");
        await saveRun(failed);
        return NextResponse.json(failed);
      }
      return NextResponse.json(
        await executeTribunal(run, openRouterCall(run.model), saveRun),
      );
    } catch {
      const current = await getRun(id);
      if (current && ["advocates", "judges"].includes(current.status)) {
        await saveRun(
          failRun(current, "Execution stopped before the tribunal finished."),
        );
      }
      return NextResponse.json(
        {
          error:
            "Execution did not complete. Reload the run for its latest state.",
        },
        { status: 500 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "The tribunal could not be started or saved." },
      { status: 503 },
    );
  }
}
