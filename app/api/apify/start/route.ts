import { NextRequest, NextResponse } from "next/server";
import { detectUrl } from "@/lib/detect";
import { getActorId, buildActorInput } from "@/lib/actors";
import { startActorRun } from "@/lib/apify";

export async function POST(req: NextRequest) {
  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawUrl = body.url ?? "";
  const detected = detectUrl(rawUrl);
  if (!detected) {
    return NextResponse.json(
      {
        error:
          "Couldn't recognize this as a public TikTok, Instagram, or Facebook video/reel/post/profile/page link.",
      },
      { status: 400 },
    );
  }

  try {
    const actorId = getActorId(detected.platform, detected.type);
    const input = buildActorInput(detected.platform, detected.type, detected.url);
    const run = await startActorRun(actorId, input);
    return NextResponse.json({
      runId: run.id,
      platform: detected.platform,
      type: detected.type,
      url: detected.url,
    });
  } catch (err) {
    console.error("Failed to start fetch job:", err);
    return NextResponse.json(
      { error: "Couldn't start fetching this link right now. Please try again in a moment." },
      { status: 502 },
    );
  }
}
