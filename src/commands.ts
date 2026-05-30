import { readConfig, setUser } from "./config";
import { createUser, dropAllUsers, getAllUsers, getUserByName, getUserById } from "./lib/db/queries/users";
import { fetchFeed } from "./feed";
import { createFeed, getFeedByUrl, getFeeds, createFeedFollow, getFeedFollowByUser, removeFeedFollow, getNextFeedToFetch, markFeedFetched } from "./lib/db/queries/feeds";
import { feeds, users, User } from "./lib/db/schema";
import { createPost, getPostsForUser } from "./lib/db/queries/posts";

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

export type UserCommandHandler = (
    cmdName: string,
    user: User,
    ...args: string[]
) => Promise<void>;

export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
    return async (cmdName: string, ...args: string[]) => {
        const user = await getCurrentUser();
        await handler(cmdName, user, ...args);
    }
}

async function getCurrentUser() : Promise<User> {
    const current = readConfig();
    //console.log(`current config: ${JSON.stringify(current)}`);
    if (!current.currentUserName) {
        throw new Error('Please login first to add a feed.');
    }
    return await getUser(current.currentUserName);
}

async function getUser(userName: string) : Promise<User> {
    const user = await getUserByName(userName);
    //console.log(`fetched user ${user} ${JSON.stringify(user)}`);
    if (!user) {
        throw new Error('User not found.');
    }
    return user;
}

export type CommandsRegistry = {
    [commandName: string]: CommandHandler;
}

export function registerCommand(registry: CommandsRegistry, cmdName: string, handler: CommandHandler): void {
    registry[cmdName] = handler;
}

export async function runCommand(registry: CommandsRegistry, cmdName: string, ...args: string[]): Promise<void> {
    const handler = registry[cmdName];
    if (handler) {
        //console.log(`running command ${cmdName} with args ${args} and handler ${handler}`);
        await handler(cmdName, ...args);
    }
}

export async function handlerLogin(cmdName: string, ...args: string[]): Promise<void> {
    if (args.length < 1) {
        throw new Error('Username is expected for login command.');
    }

    const userName = args[0];

    const user = await getUser(userName);

    setUser(userName);
    console.log(`username set to ${userName}`);
}

export async function handleRegister(cmdName: string, ...args: string[]): Promise<void> {
    if (args.length < 1) {
        throw new Error('Username is expected for register command.');
    }
    const userName = args[0];

    const users = await getUserByName(userName);
    if(users) {
        throw new Error('User already exists. Please choose a different username.');
    }

    const user = await createUser(userName);
    setUser(userName);
    console.log(`User ${userName} registered and logged in successfully. data: ${JSON.stringify(user)}`);
}

export async function handleReset(cmdName: string, ...args: string[]): Promise<void> {
    await dropAllUsers();
    console.log("All users dropped successfully.");
}

export async function handleUsers(cmdName: string, ...args: string[]): Promise<void> {
    const users = await getAllUsers();
    console.log("All users:");
    const current = readConfig();
    users.forEach(user => console.log(`* ${user.name} ${current.currentUserName === user.name ? '(current)' : ''}`));
}

export async function handleAggregate(cmdName: string, ...args: string[]): Promise<void> {

    if(args.length < 1) {
        throw new Error('Aggregate command expects a time between requests as a string e.g. 1s, 1m, 1h');
    }

    const timeStr = args[0];
    const timeMs = parseTime(timeStr);

    console.log(`Collecting feeds every ${timeStr}`);

    await scrapeFeeds();  

    const interval = setInterval(async () => {
        try {
            await scrapeFeeds();    
        } catch (err) {
            console.error(`Error scraping feeds: ${err.message}`);
        }
    }, timeMs);

    await new Promise((resolve) => {
        process.on("SIGINT", () => {
        console.log("Shutting down feed aggregator")
        clearInterval(interval);
        resolve();
        });
    });

    //const feed = await fetchFeed("https://www.wagslane.dev/index.xml");
    //console.log(`${JSON.stringify(feed)}`)
}

function parseTime(timeStr: string): number {
    const match = timeStr.match(/^(\d+)(ms|s|m|h)$/);
    console.log(`match: ${match}`);
    if (!match) {
        throw new Error('Invalid time format. Please use a string like "1s", "1m", "1h", or "1000ms".');
    }
    const [, value, unit] = match;
    const num = parseInt(value);
    switch (unit) {
        case 'ms':
            return num;
        case 's':
            return num * 1000;
        case 'm':
            return num * 60 * 1000;
        case 'h':
            return num * 60 * 60 * 1000;
        default:
            throw new Error('Invalid time unit. Please use "ms", "s", "m", or "h".');
    }
}

export async function handleAddFeed(cmdName: string, user: User, ...args: string[]): Promise<void> {
    if (args.length < 2) {
        throw new Error('Feed URL and name are expected for add-feed command.');
    }

    //console.log(`using user: ${JSON.stringify(user)}`);

    const [name, url] = args;

    const feed = await createFeed(url, name, user.id);
    const feedFollow = await createFeedFollow(feed.id, user.id);
    printFeed(feed, user);
}

export async function handleUnFollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
   if (args.length < 1) {
        throw new Error('URL is expected for follow command.');
    }
    const url = args[0];
    
    const feed = await getFeed(url);
    const result = await removeFeedFollow(feed.id, user.id);
    //console.log(`Unfollowed feed: ${feed.name}`);
}

async function getFeed(url: string) {
    const feed = await getFeedByUrl(url);
    if (!feed) {
        throw new Error('Feed not found. Please check the URL and try again.');
    }
    return feed;
}

async function scrapeFeeds() : Promise<void> {
    const nextFeed = await getNextFeedToFetch();
    //console.log("next feed: " + JSON.stringify(nextFeed));
    if(!nextFeed) {
        throw new Error('No feeds found to fetch.');
    }
    
    const feedData = await fetchFeed(nextFeed.url);

    const marked = await markFeedFetched(nextFeed.id);

    let count = 0;
    for(const item of feedData.channel.item) {
        if(count == 0) console.log(`Item: ${JSON.stringify(item)}`);
        count++;
        await createPost(item.title, item.link, item.description, new Date(item.pubDate), nextFeed.id);
    }
}

export async function handleBrowse(cmdName: string, user: User, ...args: string[]): Promise<void> {
    const posts = await getPostsForUser(user.id);
    //console.log(`Posts for ${user.name}:`);

    const limit = args[0] ? parseInt(args[0]) : 2;

    for(let i = 0; i < limit; i++) {
        console.log(`* ${posts[i].posts.title}`);
    }
}

function printFeed(feed: typeof feeds.$inferSelect, user: typeof users.$inferSelect) {

    console.log(`Feed: ${feed.name} (${feed.url}), added by ${user.name}`);

}

export async function handleFeeds(cmdName: string, ...args: string[]): Promise<void> {
    const feeds = await getFeeds();
    console.log("All feeds:");

    for(const feed of feeds) {
        const user = await getUserById(feed.user_id);
        console.log(`* feed name: ${feed.name}, url: (${feed.url}) added by ${user.name}`)
    }
}

export async function handleFollow(cmdName: string, user: User, ...args: string[]): Promise<void> {
    if (args.length < 1) {
        throw new Error('URL is expected for follow command.');
    }
    const url = args[0];
    const feed = await getFeed(url);

    const result = await createFeedFollow(feed.id, user.id);

    console.log(`${result[1]} ${result[2]}`);

}

export async function handleFollowing(cmdName: string, user: User, ...args: string[]): Promise<void> {
    const follows = await getFeedFollowByUser(user.id);
    console.log(`Feeds followed by ${user.name}:`);
    follows.forEach(follow => {
        console.log(`* ${follow.feeds.name}`);
    });
}


