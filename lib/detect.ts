export type Platform = "tiktok" | "instagram" | "facebook";
export type ItemType = "video" | "profile" | "post" | "page";

export interface DetectedUrl {
  platform: Platform;
  type: ItemType;
  url: string;
}

const FB_POST_PATTERN = /\/(posts|videos|watch|reel|photo|photos)(\/|\.php)|permalink\.php|story_fbid=/i;

export function detectUrl(raw: string): DetectedUrl | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let u: URL;
  try {
    u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const path = u.pathname;

  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    if (/\/video\/\d+/.test(path)) {
      return { platform: "tiktok", type: "video", url: u.toString() };
    }
    if (/^\/@[^/]+\/?$/.test(path)) {
      return { platform: "tiktok", type: "profile", url: u.toString() };
    }
    return null;
  }

  if (host === "instagram.com" || host.endsWith(".instagram.com")) {
    if (/\/(p|reel|reels|tv)\/[^/]+/.test(path)) {
      return { platform: "instagram", type: "post", url: u.toString() };
    }
    if (/^\/[^/]+\/?$/.test(path)) {
      return { platform: "instagram", type: "profile", url: u.toString() };
    }
    return null;
  }

  if (host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.watch") {
    if (host === "fb.watch") {
      return { platform: "facebook", type: "post", url: u.toString() };
    }
    if (FB_POST_PATTERN.test(path) || FB_POST_PATTERN.test(u.search)) {
      return { platform: "facebook", type: "post", url: u.toString() };
    }
    if (/^\/[^/]+\/?$/.test(path) || /^\/pages\//.test(path) || u.searchParams.has("id")) {
      return { platform: "facebook", type: "page", url: u.toString() };
    }
    return null;
  }

  return null;
}
