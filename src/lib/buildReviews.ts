import { readFile } from "node:fs/promises";
import path from "node:path";
import { getReviews, type Review } from "./feed";

let reviews: Promise<Review[]> | undefined;

async function load(): Promise<Review[]> {
  // LOCAL_FEEDS=1 reads the builds next door, to preview before they go live.
  const list = process.env.LOCAL_FEEDS
    ? await getReviews(({ source }) =>
        readFile(
          path.resolve("..", source.toLowerCase(), "dist/rss.xml"),
          "utf8"
        )
      )
    : await getReviews();
  for (const source of ["Tech", "Goods"]) {
    if (!list.some(review => review.source === source)) {
      throw new Error(`No ${source} reviews found. Is its RSS feed online?`);
    }
  }
  return list;
}

/** The reviews written into the pages at build time, read once per build. */
export const getBuildReviews = () => (reviews ??= load());
