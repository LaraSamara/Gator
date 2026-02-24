import {readConfig, setUser } from "./config.js";
import { createUser, getUserByName, deleteAllUsers, getUsers } from "./lib/db/queries/users.js";
import { fetchFeed } from "./rss.js";
import { createFeed } from "./lib/db/queries/feeds.js";
import { feeds, users } from "./lib/db/schema.js";
import { getFeedsWithUsers } from "./lib/db/queries/feeds.js";
import { getFeedByUrl, createFeed } from "./lib/db/queries/feeds.js";
import { createFeedFollow, getFeedFollowsForUser } from "./lib/db/queries/feedFollows.js";
import { deleteFeedFollowByUserAndUrl } from "./lib/db/queries/feedFollows.js";
import { scrapeFeeds } from "./scrape.js";
import { getPostsForUser } from "./lib/db/queries/posts.js";

export type User = typeof users.$inferSelect;
export type Feed = typeof feeds.$inferSelect;

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
export type CommandsRegistry = Record<string, CommandHandler>;
export type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

export async function handlerLogin(cmdName: string, ...args: string[]) {
  if (args.length < 1) {
    throw new Error("username is required");
  }

  const username = args[0];

  const user = await getUserByName(username);
  if (!user) {
    throw new Error("user does not exist");
  }

  setUser(username);
  console.log(`Current user set to ${username}`);
}

export function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
): void {
  registry[cmdName] = handler;
}

export async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const handler = registry[cmdName];
  if (!handler) {
    throw new Error(`unknown command: ${cmdName}`);
  }
  await handler(cmdName, ...args);
}

export async function handlerRegister(cmdName: string, ...args: string[]) {
  if (args.length < 1) {
    throw new Error("name is required");
  }

  const name = args[0];

  const existing = await getUserByName(name);
  if (existing) {
    throw new Error("user already exists");
  }

  const user = await createUser(name);

  setUser(name);

  console.log(`User created: ${name}`);
  console.log(user);
}

export async function handlerReset(cmdName: string, ...args: string[]) {
  await deleteAllUsers();
  console.log("Database reset successfully");
}

export async function handlerUsers(cmdName: string, ...args: string[]) {
  const cfg = readConfig();
  const current = cfg.currentUserName;

  const all = await getUsers();

  for (const u of all) {
    const suffix = current && u.name === current ? " (current)" : "";
    console.log(`* ${u.name}${suffix}`);
  }
}

function printFeed(feed: Feed, user: User) {
  console.log(`* Feed: ${feed.name}`);
  console.log(`  URL: ${feed.url}`);
  console.log(`  Added by: ${user.name}`);
}

export async function handlerAddFeed(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 2) {
    throw new Error("name and url are required");
  }

  const [name, url] = args;

  const feed = await createFeed(name, url, user.id);

  printFeed(feed, user);

const ff = await createFeedFollow(user.id, feed.id);
printFollow({ feedName: ff.feedName, userName: ff.userName });

}

export async function handlerFeeds(cmdName: string, ...args: string[]) {
  const rows = await getFeedsWithUsers();

  for (const r of rows) {
    console.log(`* ${r.feedName}`);
    console.log(`  ${r.feedUrl}`);
    console.log(`  added by: ${r.userName}`);
  }
}

function printFollow(ff: { feedName: string; userName: string }) {
  console.log(`* ${ff.feedName} followed by ${ff.userName}`);
}

export async function handlerFollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 1) throw new Error("url is required");

  const url = args[0];

  const feed = await getFeedByUrl(url);
  if (!feed) throw new Error("feed not found");

  const ff = await createFeedFollow(user.id, feed.id);
  printFollow({ feedName: ff.feedName, userName: ff.userName });
}

export async function handlerFollowing(cmdName: string, user: User, ...args: string[]) {
  const follows = await getFeedFollowsForUser(user.id);

  for (const f of follows) {
    console.log(`* ${f.feedName}`);
  }
}

export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const cfg = readConfig();
    const userName = cfg.currentUserName;
    if (!userName) {
      throw new Error("no current user set");
    }

    const user = await getUserByName(userName);
    if (!user) {
      throw new Error(`User ${userName} not found`);
    }

    await handler(cmdName, user, ...args);
  };
}

export async function handlerUnfollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 1) {
    throw new Error("url is required");
  }

  const url = args[0];

  await deleteFeedFollowByUserAndUrl(user.id, url);
  console.log("Unfollowed feed");
}

function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);
  if (!match) throw new Error("invalid duration. use: 100ms, 5s, 2m, 1h");

  const value = Number(match[1]);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
  };

  return value * multipliers[unit];
}

export async function handlerAgg(cmdName: string, ...args: string[]) {
  if (args.length < 1) {
    throw new Error("time_between_reqs is required (e.g. 10s, 1m)");
  }

  const timeBetweenRequests = parseDuration(args[0]);
  console.log(`Collecting feeds every ${args[0]}`);

  const handleError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("agg error:", msg);
  };

  scrapeFeeds().catch(handleError);

  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenRequests);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}

export async function handlerBrowse(cmdName: string, user: User, ...args: string[]) {
  let limit = 2;

  if (args.length >= 1) {
    const n = Number(args[0]);
    if (!Number.isInteger(n) || n <= 0) {
      throw new Error("limit must be a positive integer");
    }
    limit = n;
  }

  const rows = await getPostsForUser(user.id, limit);

  for (const r of rows) {
    const when = r.publishedAt ? new Date(r.publishedAt).toISOString() : "unknown date";
    const title = r.title ?? "(no title)";
    console.log(`* ${title}`);
    console.log(`  ${r.url}`);
    console.log(`  from: ${r.feedName} • published: ${when}`);
  }
}
