export type Review = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  source: "Tech" | "Goods";
  /** File name in /art/, colour of the stage behind it, and its caption. */
  art: string;
  stage: string;
  label: string;
};

type Source = { source: Review["source"]; host: string };

const SOURCES: Source[] = [
  { source: "Tech", host: "tech.okeyreview.com" },
  { source: "Goods", host: "goods.okeyreview.com" },
];
const STAGES = ["mint", "sky", "lilac", "peach", "lemon"];
const POLICY_PATH =
  /\/posts\/policy\/|\/(privacy-policy|terms-of-service|affiliate-disclosure|cookie-policy|editorial-policy)\/?$/i;
const POLICY_TITLE =
  /\b(privacy policy|terms of service|affiliate disclosure|cookie policy|editorial policy)\b/i;

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function readTag(xml: string, name: string, attributes = "(?:\\s[^>]*)?"): string {
  const match = xml.match(
    new RegExp(`<${name}${attributes}>([\\s\\S]*?)</${name}\\s*>`, "i")
  );
  if (!match) return "";
  return decode(match[1].trim())
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Reviews in one RSS feed, without its policy pages. */
export function parseFeed(xml: string, { source, host }: Source): Review[] {
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].flatMap(
    ([, item]) => {
      const title = readTag(item, "title");
      const link = readTag(item, "link");
      const date = Date.parse(readTag(item, "pubDate"));
      if (!title || Number.isNaN(date) || !URL.canParse(link)) return [];

      const { protocol, hostname, pathname } = new URL(link);
      if (protocol !== "https:" || hostname !== host) return [];
      if (POLICY_PATH.test(pathname) || POLICY_TITLE.test(title)) return [];

      const art = readTag(item, "category", ' domain="art"');
      const stage = readTag(item, "category", ' domain="stage"');
      return [
        {
          title,
          link,
          description: readTag(item, "description"),
          pubDate: new Date(date).toISOString(),
          source,
          art: /^[a-z0-9-]+$/.test(art) ? art : "ring",
          stage: STAGES.includes(stage) ? stage : "sky",
          label: readTag(item, "category", ""),
        },
      ];
    }
  );
}

async function fetchFeed({ host }: Source): Promise<string> {
  const response = await fetch(`https://${host}/rss.xml`, {
    headers: { accept: "application/rss+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(8000),
  });
  return response.ok ? response.text() : "";
}

/** Newest reviews from both sites. A site that is down is left out. */
export async function getReviews(read = fetchFeed): Promise<Review[]> {
  const feeds = await Promise.all(
    SOURCES.map(async source => {
      try {
        return parseFeed(await read(source), source);
      } catch {
        return [];
      }
    })
  );
  return feeds.flat().sort((a, b) => b.pubDate.localeCompare(a.pubDate));
}
