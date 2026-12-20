import { NextResponse } from "next/server";
import { getRun } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const run = await getRun((await context.params).id);
    if (!run)
      return NextResponse.json(
        { error: "This tribunal run is unavailable." },
        { status: 404 },
      );
    return NextResponse.json(run, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Could not load the tribunal run." },
      { status: 503 },
    );
  }
}
