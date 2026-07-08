import type { ItemType, Platform } from "./detect";

// Apify actor ids, "~" separated (username~actor-name).
// Swap these out any time for alternatives from the Apify Store.
export const ACTOR_IDS: Record<string, string> = {
  "tiktok:video": "clockworks~tiktok-scraper",
  "tiktok:profile": "clockworks~tiktok-scraper",
  "instagram:post": "apify~instagram-post-scraper",
  "instagram:profile": "apify~instagram-followers-count-scraper",
  "facebook:post": "apify~facebook-posts-scraper",
  "facebook:page": "apify~facebook-pages-scraper",
};

export function getActorId(platform: Platform, type: ItemType): string {
  const id = ACTOR_IDS[`${platform}:${type}`];
  if (!id) throw new Error(`No actor configured for ${platform}:${type}`);
  return id;
}

export function buildActorInput(platform: Platform, type: ItemType, url: string): Record<string, unknown> {
  switch (`${platform}:${type}`) {
    case "tiktok:video":
      return {
        postURLs: [url],
        shouldDownloadVideos: false,
        shouldDownloadCovers: false,
        shouldDownloadSubtitles: false,
        shouldDownloadSlideshowImages: false,
      };
    case "tiktok:profile":
      return {
        profiles: [url],
        resultsPerPage: 1,
        profileScrapeSections: ["videos"],
        profileSorting: "latest",
        shouldDownloadVideos: false,
        shouldDownloadCovers: false,
      };
    case "instagram:post":
      return {
        username: [url],
        dataDetailLevel: "detailedData",
      };
    case "instagram:profile":
      return {
        usernames: [url],
      };
    case "facebook:post":
      return {
        startUrls: [{ url }],
        resultsLimit: 1,
      };
    case "facebook:page":
      return {
        startUrls: [{ url }],
      };
    default:
      throw new Error(`No input builder for ${platform}:${type}`);
  }
}
