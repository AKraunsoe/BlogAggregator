import { XMLParser, XMLBuilder, XMLValidator} from"fast-xml-parser";

type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {

    let feed;

    try {
        const response = await fetch(feedURL, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/xml',
                "User-Agent": 'gator'
            }
        });
        const xml = await response.text();
        const parser = new XMLParser();
        feed = parser.parse(xml);

    } catch (err) {
        throw new Error(`Failed to fetch RSS feed from ${feedURL}: ${err.message}`);
    }

    if(!feed || !feed.rss || !feed.rss.channel){
        throw new Error(`Invalid RSS feed format, feed: ${feed}`);
    }

    if(!feed.rss.channel.title){
        throw new Error(`Missing title in RSS feed, feed: ${feed}`);
    }
    if(!feed.rss.channel.link){
        throw new Error(`Missing link in RSS feed, feed: ${feed}`);
    }
    if(!feed.rss.channel.description){
        throw new Error(`Missing description in RSS feed, feed: ${feed}`);
    }

    const title = feed.rss.channel.title;
    const link = feed.rss.channel.link;
    const description = feed.rss.channel.description;
    const items: RSSItem[] = [];

    if(feed.rss.channel.item){
        if(Array.isArray(feed.rss.channel.item)){
            for(const item of feed.rss.channel.item){
                if(!item.title){
                    break;
                }
                if(!item.link){
                    break;
                }
                if(!item.description){
                    break;
                }
                if(!item.pubDate){
                    break;
                }
                const rssItem: RSSItem = {
                    title: item.title,
                    link: item.link,
                    description: item.description,
                    pubDate: item.pubDate
                };
                items.push(rssItem);
            }
        }
    }

    const rssFeed: RSSFeed = {
        channel: {
            title,
            link,
            description,
            item: items
        }
    };

    return rssFeed;
}