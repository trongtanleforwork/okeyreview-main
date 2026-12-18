export type ReviewItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  source: "Tech" | "Goods";
};

const SOURCES = [
  { url: "https://tech.okeyreview.com/rss.xml", source: "Tech" as const },
  { url: "https://goods.okeyreview.com/rss.xml", source: "Goods" as const },
];

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function tag(xml: string, name: string) {
  const match = xml.match(new RegExp(`<(?:[\\w-]+:)?${name}[^>]*>([\\s\\S]*?)<\\/(?:[\\w-]+:)?${name}>`, "i"));
  return match ? decode(match[1].trim()) : "";
}

async function readFeed(source: (typeof SOURCES)[number]): Promise<ReviewItem[]> {
  try {
    const response = await fetch(source.url, { headers: { accept: "application/rss+xml, application/xml, text/xml" } });
    if (!response.ok) return [];
    const xml = await response.text();
    return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([, item]) => ({
      title: tag(item, "title").replace(/<[^>]*>/g, "").trim(),
      link: tag(item, "link").trim(),
      description: tag(item, "description").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
      pubDate: tag(item, "pubDate"),
      source: source.source,
    })).filter((item) => item.title && item.link);
  } catch {
    return [];
  }
}

export async function getLatestReviews(limit = 12): Promise<ReviewItem[]> {
  const feeds = await Promise.all(SOURCES.map(readFeed));
  return feeds.flat().sort((a, b) => {
    const dateA = new Date(a.pubDate).getTime() || 0;
    const dateB = new Date(b.pubDate).getTime() || 0;
    return dateB - dateA;
  }).slice(0, limit);
}