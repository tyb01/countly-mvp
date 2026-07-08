import { NextRequest, NextResponse } from "next/server";
import { getRunStatus, getDatasetItems } from "@/lib/apify";
import { normalizeItem } from "@/lib/normalize";
import type { ItemType, Platform } from "@/lib/detect";

const TERMINAL_FAILURE_STATUSES = new Set(["FAILED", "ABORTED", "TIMED-OUT"]);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const runId = searchParams.get("runId");
  const platform = searchParams.get("platform") as Platform | null;
  const type = searchParams.get("type") as ItemType | null;

  if (!runId || !platform || !type) {
    return NextResponse.json({ error: "Missing runId, platform, or type." }, { status: 400 });
  }

  try {
    const run = await getRunStatus(runId);

    if (run.status === "SUCCEEDED") {
      const items = await getDatasetItems(run.defaultDatasetId);
      const first = Array.isArray(items) ? items[0] : undefined;
      if (!first) {
        return NextResponse.json({
          status: "SUCCEEDED",
          error: "Couldn't retrieve details for this link. It may be private, deleted, or invalid.",
        });
      }
      const result = normalizeItem(platform, type, first);
      return NextResponse.json({ status: "SUCCEEDED", result });
    }

    if (TERMINAL_FAILURE_STATUSES.has(run.status)) {
      console.error(`Fetch job ${runId} ended with status ${run.status}`);
      return NextResponse.json({
        status: run.status,
        error: "Couldn't fetch this link right now. Please try again.",
      });
    }

    return NextResponse.json({ status: run.status });
  } catch (err) {
    console.error("Failed to check fetch job status:", err);
    return NextResponse.json(
      { error: "Something went wrong while checking this link. Please try again." },
      { status: 502 },
    );
  }
}
