const APIFY_API = "https://api.apify.com/v2";

function token(): string {
  const t = process.env.APIFY_TOKEN;
  if (!t) throw new Error("Missing APIFY_TOKEN environment variable on the server.");
  return t;
}

export interface ApifyRun {
  id: string;
  actId: string;
  status: string;
  defaultDatasetId: string;
}

export async function startActorRun(actorId: string, input: Record<string, unknown>): Promise<ApifyRun> {
  const res = await fetch(`${APIFY_API}/acts/${actorId}/runs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token()}`,
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Apify failed to start actor ${actorId} (HTTP ${res.status}): ${text.slice(0, 300)}`);
  }
  const json = await res.json();
  return json.data as ApifyRun;
}

export async function getRunStatus(runId: string): Promise<ApifyRun> {
  const res = await fetch(`${APIFY_API}/actor-runs/${runId}`, {
    headers: { Authorization: `Bearer ${token()}` },
  });
  if (!res.ok) {
    throw new Error(`Apify failed to fetch run status (HTTP ${res.status})`);
  }
  const json = await res.json();
  return json.data as ApifyRun;
}

export async function getDatasetItems(datasetId: string): Promise<unknown[]> {
  const res = await fetch(`${APIFY_API}/datasets/${datasetId}/items?clean=true`, {
    headers: { Authorization: `Bearer ${token()}` },
  });
  if (!res.ok) {
    throw new Error(`Apify failed to fetch dataset items (HTTP ${res.status})`);
  }
  return res.json();
}
