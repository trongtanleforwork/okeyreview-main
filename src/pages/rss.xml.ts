import rss from "@astrojs/rss";
import { getBuildReviews } from "../lib/buildReviews";

export async function GET() {
  const reviews = (await getBuildReviews()).slice(0, 30);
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