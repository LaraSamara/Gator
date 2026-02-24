import { fetchFeed } from "./rss.js";
import { getNextFeedToFetch, markFeedFetched } from "./lib/db/queries/feeds.js";
import { createPost } from "./lib/db/queries/posts.js";

function parsePublishedAt(pubDate: string | undefined): Date | null {
  if (!pubDate) return null;
  const ms = Date.parse(pubDate);
  if (Number.isNaN(ms)) return null;
  return new Date(ms);
}

export async function scrapeFeeds() {
  const feed = await getNextFeedToFetch();
  if (!feed) {
    console.log("No feeds found. Add some feeds first.");
    return;
  }

  await markFeedFetched(feed.id);

  console.log(`\nFetching: ${feed.name} - ${feed.url}`);

  const rss = await fetchFeed(feed.url);

  let saved = 0;
  for (const item of rss.channel.item) {
    const created = await createPost({
      feedId: feed.id,
      title: item.title ?? null,
      url: item.link, 
      description: item.description ?? null,
      publishedAt: parsePublishedAt(item.pubDate),
    });

    if (created) saved++;
  }

  console.log(`Saved ${saved} new posts`);
}
