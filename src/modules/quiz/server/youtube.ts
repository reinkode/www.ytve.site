// Server-only: public figures of a YouTube channel, for the report. Needs YOUTUBE_API_KEY.
import type { ChannelData } from "../youtube-plan/calc";

/** Accepts a channel address, a @handle or a channel identifier. */
function channelQuery(input: string) {
  const value = input.trim().replace(/^(https?:\/\/)?(www\.|m\.)?youtube\.com\//i, "").split(/[?#]/)[0];
  const [first, second] = value.split("/");
  if (first === "channel" && /^UC[\w-]{22}$/.test(second ?? "")) return `id=${second}`;
  if (/^UC[\w-]{22}$/.test(first)) return `id=${first}`;
  const handle = (["c", "user"].includes(first) ? (second ?? "") : first).replace(/^@/, "");
  return /^[\p{L}\p{N}._-]{2,100}$/u.test(handle) ? `forHandle=${encodeURIComponent(`@${handle}`)}` : null;
}

const seconds = (iso: string) => {
  const [, d, h, m, s] = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso) ?? [];
  return (Number(d) || 0) * 86_400 + (Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0);
};
const optional = (value: unknown) => (value === undefined ? null : Number(value));

export async function readChannel(input: string): Promise<ChannelData> {
  const key = process.env.YOUTUBE_API_KEY;
  const query = channelQuery(input);
  if (!key) return { state: "error" };
  if (!query) return { state: "not_found" };
  async function call(path: string) {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/${path}`, { headers: { "x-goog-api-key": key! }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(response.status === 403 ? "quota" : "error");
    return response.json();
  }
  try {
    const channel = (await call(`channels?part=snippet,statistics,brandingSettings,contentDetails&${query}`)).items?.[0];
    if (!channel) return { state: "not_found" };
    const uploads = channel.contentDetails?.relatedPlaylists?.uploads;
    // A channel without videos has no uploads list yet.
    const list = uploads ? await call(`playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}`).catch(() => ({ items: [] })) : { items: [] };
    const ids = (list.items ?? []).map((item: { contentDetails: { videoId: string } }) => item.contentDetails.videoId);
    const found = ids.length ? (await call(`videos?part=snippet,statistics,contentDetails&id=${ids.join(",")}`)).items : [];
    const branding = channel.brandingSettings ?? {};
    return {
      state: "ok",
      channel: {
        name: String(channel.snippet.title),
        description: String(channel.snippet.description ?? ""),
        created: String(channel.snippet.publishedAt),
        subs: channel.statistics.hiddenSubscriberCount ? null : Number(channel.statistics.subscriberCount),
        banner: Boolean(branding.image?.bannerExternalUrl),
        trailer: Boolean(branding.channel?.unsubscribedTrailer),
        keywords: Boolean(branding.channel?.keywords),
        handle: Boolean(channel.snippet.customUrl),
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      videos: (found as any[])
        .map((v) => ({
          title: String(v.snippet.title),
          description: String(v.snippet.description ?? ""),
          date: String(v.snippet.publishedAt),
          tags: v.snippet.tags?.length ?? 0,
          views: Number(v.statistics.viewCount ?? 0),
          likes: optional(v.statistics.likeCount),
          comments: optional(v.statistics.commentCount),
          seconds: seconds(String(v.contentDetails.duration ?? "")),
        }))
        .sort((a, b) => b.date.localeCompare(a.date)),
    };
  } catch (error) {
    return { state: error instanceof Error && error.message === "quota" ? "quota" : "error" };
  }
}
