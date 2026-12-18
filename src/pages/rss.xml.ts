import rss from "@astrojs/rss";
import { getLatestReviews } from "../lib/feed";

export async function GET() {
  const reviews = await getLatestReviews(30);
  return rss({
    title: "OkeyReview — Latest reviews",
    description: "Latest reviews from OkeyReview Tech and OkeyReview Goods.",
    site: "https://okeyreview.com",
    items: reviews.map((item) => ({
      title: `[${item.source}] ${item.title}`,
      description: item.description,
      link: item.link,
      pubDate: new Date(item.pubDate),
    })),
  });
}