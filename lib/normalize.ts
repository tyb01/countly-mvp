import type { ItemType, Platform } from "./detect";

export interface NormalizedResult {
  label?: string | null;
  followers?: number | null;
  pageLikes?: number | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
}

function get(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

// Tries several candidate field paths in order (actor output field names
// occasionally differ between versions) and returns the first number found.
function pickNumber(item: unknown, paths: string[]): number | null {
  for (const path of paths) {
    const value = get(item, path);
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) {
      return Number(value);
    }
  }
  return null;
}

function pickString(item: unknown, paths: string[]): string | null {
  for (const path of paths) {
    const value = get(item, path);
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return null;
}

export function normalizeItem(platform: Platform, type: ItemType, item: unknown): NormalizedResult {
  switch (`${platform}:${type}`) {
    case "tiktok:video":
      return {
        label: pickString(item, ["webVideoUrl", "id"]),
        views: pickNumber(item, ["playCount"]),
        likes: pickNumber(item, ["diggCount"]),
        comments: pickNumber(item, ["commentCount"]),
      };
    case "tiktok:profile":
      return {
        label: pickString(item, ["authorMeta.name", "authorMeta.nickName"]),
        followers: pickNumber(item, ["authorMeta.fans", "fans", "followerCount"]),
      };
    case "instagram:post":
      return {
        label: pickString(item, ["shortCode", "url", "id"]),
        views: pickNumber(item, ["videoPlayCount", "videoViewCount"]),
        likes: pickNumber(item, ["likesCount"]),
        comments: pickNumber(item, ["commentsCount"]),
      };
    case "instagram:profile":
      return {
        label: pickString(item, ["username", "fullName", "account"]),
        followers: pickNumber(item, [
          "followersCount",
          "followerCount",
          "followers",
          "edge_followed_by.count",
        ]),
      };
    case "facebook:post":
      return {
        label: pickString(item, ["url", "postId", "topLevelUrl"]),
        likes: pickNumber(item, ["likes", "likesCount"]),
        comments: pickNumber(item, ["comments", "commentsCount"]),
        views: pickNumber(item, ["viewsCount", "videoViewCount"]),
      };
    case "facebook:page":
      return {
        label: pickString(item, ["title", "facebookUrl", "pageName"]),
        followers: pickNumber(item, ["followers", "followersCount"]),
        pageLikes: pickNumber(item, ["likes", "likesCount"]),
      };
    default:
      return {};
  }
}
