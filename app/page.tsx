"use client";

import { useEffect, useRef, useState } from "react";

type Platform = "tiktok" | "instagram" | "facebook";
type ItemType = "video" | "profile" | "post" | "page";
type JobStatus = "starting" | "running" | "done" | "error";

interface NormalizedResult {
  label?: string | null;
  followers?: number | null;
  pageLikes?: number | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
}

interface Job {
  id: string;
  inputUrl: string;
  status: JobStatus;
  platform?: Platform;
  type?: ItemType;
  runId?: string;
  result?: NormalizedResult;
  error?: string;
  attempts: number;
}

const MAX_POLL_ATTEMPTS = 60; // ~3 minutes at 3s intervals
const POLL_INTERVAL_MS = 3000;

const TYPE_LABEL: Record<string, string> = {
  video: "Video",
  profile: "Profile",
  post: "Post",
  page: "Page",
};

const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
};

function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString("en-US");
}

function parseUrls(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export default function HomePage() {
  const [input, setInput] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const hasRunning = jobs.some((j) => j.status === "running");
    if (!hasRunning) {
      if (pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
      return;
    }
    if (pollTimer.current) return;

    pollTimer.current = setInterval(async () => {
      setJobs((current) => {
        const running = current.filter((j) => j.status === "running");
        if (running.length === 0) return current;

        running.forEach(async (job) => {
          try {
            const params = new URLSearchParams({
              runId: job.runId!,
              platform: job.platform!,
              type: job.type!,
            });
            const res = await fetch(`/api/apify/status?${params.toString()}`);
            const data = await res.json();

            setJobs((prev) =>
              prev.map((j) => {
                if (j.id !== job.id) return j;
                if (!res.ok || data.error) {
                  return { ...j, status: "error", error: data.error ?? "Unknown error." };
                }
                if (data.status === "SUCCEEDED") {
                  if (data.error) {
                    return { ...j, status: "error", error: data.error };
                  }
                  return { ...j, status: "done", result: data.result as NormalizedResult };
                }
                const attempts = j.attempts + 1;
                if (attempts >= MAX_POLL_ATTEMPTS) {
                  return { ...j, status: "error", error: "This is taking longer than expected. Please try again." };
                }
                return { ...j, attempts };
              }),
            );
          } catch {
            setJobs((prev) =>
              prev.map((j) =>
                j.id === job.id ? { ...j, status: "error", error: "Network error while polling." } : j,
              ),
            );
          }
        });

        return current;
      });
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    };
  }, [jobs]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const urls = parseUrls(input);
    if (urls.length === 0) return;

    setSubmitting(true);
    const initialJobs: Job[] = urls.map((url, i) => ({
      id: `${Date.now()}-${i}`,
      inputUrl: url,
      status: "starting",
      attempts: 0,
    }));
    setJobs(initialJobs);

    await Promise.all(
      initialJobs.map(async (job) => {
        try {
          const res = await fetch("/api/apify/start", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: job.inputUrl }),
          });
          const data = await res.json();
          setJobs((prev) =>
            prev.map((j) => {
              if (j.id !== job.id) return j;
              if (!res.ok) {
                return { ...j, status: "error", error: data.error ?? "Failed to start." };
              }
              return {
                ...j,
                status: "running",
                runId: data.runId,
                platform: data.platform,
                type: data.type,
              };
            }),
          );
        } catch {
          setJobs((prev) =>
            prev.map((j) => (j.id === job.id ? { ...j, status: "error", error: "Network error." } : j)),
          );
        }
      }),
    );
    setSubmitting(false);
  }

  const anyRunning = jobs.some((j) => j.status === "starting" || j.status === "running");

  return (
    <main className="page">
      <header className="page-header">
        <h1>Social Count Checker</h1>
        <p>
          Paste public TikTok, Instagram, or Facebook links below to pull current views, likes,
          comments, and follower counts.
        </p>
      </header>

      <form className="card" onSubmit={handleSubmit}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            "One link per line, for example:\n" +
            "https://www.tiktok.com/@someuser/video/7123456789012345678\n" +
            "https://www.tiktok.com/@someuser\n" +
            "https://www.instagram.com/p/ABCDEFGhijk/\n" +
            "https://www.instagram.com/someuser/\n" +
            "https://www.facebook.com/somepage/posts/1234567890\n" +
            "https://www.facebook.com/somepage/"
          }
        />
        <div className="card-footer">
          <span className="hint">
            Supports TikTok/Instagram videos, reels &amp; posts, and TikTok/Instagram/Facebook
            profiles &amp; pages.
          </span>
          <button type="submit" disabled={submitting || anyRunning || parseUrls(input).length === 0}>
            {submitting || anyRunning ? "Checking..." : "Check counts"}
          </button>
        </div>
      </form>

      {jobs.length > 0 && (
        <div className="card results-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Link</th>
                <th>Platform</th>
                <th>Type</th>
                <th>Followers</th>
                <th>Page likes</th>
                <th>Views</th>
                <th>Likes</th>
                <th>Comments</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td className="url-cell">
                    <a href={job.inputUrl} target="_blank" rel="noreferrer">
                      {job.inputUrl}
                    </a>
                  </td>
                  <td className="platform-badge">{job.platform ? PLATFORM_LABEL[job.platform] : "—"}</td>
                  <td className="platform-badge">{job.type ? TYPE_LABEL[job.type] : "—"}</td>
                  <td>{formatNumber(job.result?.followers)}</td>
                  <td>{formatNumber(job.result?.pageLikes)}</td>
                  <td>{formatNumber(job.result?.views)}</td>
                  <td>{formatNumber(job.result?.likes)}</td>
                  <td>{formatNumber(job.result?.comments)}</td>
                  <td>
                    {job.status === "done" && <span className="pill status-done">Done</span>}
                    {(job.status === "running" || job.status === "starting") && (
                      <span className="pill status-running">Running</span>
                    )}
                    {job.status === "error" && (
                      <>
                        <span className="pill status-error">Error</span>
                        <div className="error-row-msg">{job.error}</div>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <footer className="page-footer">
        Data is fetched live from public TikTok, Instagram, and Facebook content. Nothing is
        stored after your session ends.
      </footer>
    </main>
  );
}
