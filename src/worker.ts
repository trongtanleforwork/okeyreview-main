interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}
interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

type Review = {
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

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function readTag(xml: string, name: string): string {
  const pattern = "<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + "\\s*>";
  const match = xml.match(new RegExp(pattern, "i"));
  return match ? decode(match[1].trim()).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
}

async function readFeed(source: (typeof SOURCES)[number]): Promise<Review[]> {
  try {
    const response = await fetch(source.url, {
      headers: { accept: "application/rss+xml, application/xml, text/xml" },
    });
    if (!response.ok) return [];
    const xml = await response.text();
    return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)]
      .map(([, item]) => {
        const title = readTag(item, "title");
        const link = readTag(item, "link");
        const pubDate = readTag(item, "pubDate");
        return {
          title,
          link,
          description: readTag(item, "description"),
          pubDate: Number.isNaN(Date.parse(pubDate)) ? new Date().toISOString() : new Date(pubDate).toISOString(),
          source: source.source,
        };
      })
      .filter((item) => {
        if (!item.title || !/^https:\/\//i.test(item.link)) return false;
        const title = item.title.toLowerCase();
        const path = new URL(item.link).pathname.toLowerCase();
        const excludedPath = /\/posts\/policy\//.test(path) ||
          /\/(privacy-policy|terms-of-service|affiliate-disclosure|cookie-policy|editorial-policy)\/?$/.test(path);
        const excludedTitle = /\b(privacy policy|terms of service|affiliate disclosure|cookie policy|editorial policy)\b/.test(title);
        return !excludedPath && !excludedTitle;
      });
  } catch {
    return [];
  }
}

async function getReviews(): Promise<Review[]> {
  const feeds = await Promise.all(SOURCES.map(readFeed));
  return feeds.flat().sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));
}

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContextLike): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "GET" && (url.pathname === "/api/reviews" || url.pathname === "/rss.xml")) {
      const cacheKey = new Request(new URL(url.pathname + (url.pathname === "/api/reviews" ? "?v=2&limit=all" : "?v=2"), url.origin));
      const cache = (caches as CacheStorage & { default: Cache }).default;
      let reviews: Review[] | null = null;
      const cached = await cache.match(cacheKey);
      if (cached) {
        try { reviews = await cached.json() as Review[]; } catch { reviews = null; }
      }
      if (!reviews || reviews.length === 0) {
        reviews = await getReviews();
        const cacheResponse = new Response(JSON.stringify(reviews), {
          headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300" },
        });
        if (reviews.length > 0) ctx.waitUntil(cache.put(cacheKey, cacheResponse));
      }
      if (url.pathname === "/api/reviews") {
        const requested = Number(url.searchParams.get("limit") || 12);
        const limit = Number.isFinite(requested) ? Math.min(30, Math.max(1, Math.floor(requested))) : 12;
        return Response.json(reviews.slice(0, limit), {
          headers: { "cache-control": "public, max-age=60, s-maxage=300", "access-control-allow-origin": "*" },
        });
      }
      const items = reviews.slice(0, 30).map((item) => `<item><title>${xmlEscape("[" + item.source + "] " + item.title)}</title><link>${xmlEscape(item.link)}</link><guid isPermaLink="true">${xmlEscape(item.link)}</guid><description>${xmlEscape(item.description)}</description><pubDate>${new Date(item.pubDate).toUTCString()}</pubDate></item>`).join("");
      const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>OkeyReview — Latest reviews</title><link>https://okeyreview.com/</link><description>Latest reviews from OkeyReview Tech and OkeyReview Goods.</description>${items}</channel></rss>`;
      return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" } });
    }
    return env.ASSETS.fetch(request);
  },
};
