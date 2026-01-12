import axios from 'axios';
import * as cheerio from 'cheerio';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

// Craigslist Buffalo area - RSS feeds (more reliable than HTML scraping)
const CRAIGSLIST_RSS_FEEDS = [
  { url: 'https://buffalo.craigslist.org/search/jjj?format=rss&query=', category: 'All Jobs' },
  { url: 'https://buffalo.craigslist.org/search/sof?format=rss&query=', category: 'Software' },
  { url: 'https://buffalo.craigslist.org/search/web?format=rss&query=', category: 'Web/Design' },
  { url: 'https://buffalo.craigslist.org/search/ofc?format=rss&query=', category: 'Office' },
  { url: 'https://buffalo.craigslist.org/search/ret?format=rss&query=', category: 'Retail' },
  { url: 'https://buffalo.craigslist.org/search/fbh?format=rss&query=', category: 'Food/Bev' },
  { url: 'https://buffalo.craigslist.org/search/csr?format=rss&query=', category: 'Customer Service' },
  { url: 'https://buffalo.craigslist.org/search/lab?format=rss&query=', category: 'Labor' },
  { url: 'https://buffalo.craigslist.org/search/ggg?format=rss&query=', category: 'Gigs' },
];

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export async function scrapeCraigslist(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  const seenLinks = new Set<string>();
  let totalFound = 0;

  for (const feed of CRAIGSLIST_RSS_FEEDS) {
    try {
      const url = `${feed.url}${encodeURIComponent(query)}`;

      const response = await axios.get(url, {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'application/rss+xml, application/xml, text/xml, */*',
        },
        timeout: 15000,
      });

      // Parse RSS/XML
      const $ = cheerio.load(response.data, { xmlMode: true });

      const items = $('item').toArray();
      console.log(`Craigslist ${feed.category}: Found ${items.length} listings via RSS`);

      for (const item of items.slice(0, 20)) {
        try {
          const $item = $(item);

          const title = $item.find('title').text().trim();
          const link = $item.find('link').text().trim();
          const description = $item.find('description').text().trim();
          const dateStr = $item.find('pubDate').text().trim();

          if (!title || !link || seenLinks.has(link)) continue;
          seenLinks.add(link);

          // Extract price from description if present
          const priceMatch = description.match(/\$[\d,]+(?:\.\d{2})?/);
          const price = priceMatch ? priceMatch[0] : undefined;

          const combinedText = `${title} ${description}`;
          const { isFastPay, keywords } = detectFastPay(combinedText);

          const opportunity: Opportunity = {
            id: generateId(),
            source: 'Craigslist',
            title: title,
            description: description.slice(0, 300) || `${title} - ${feed.category} listing in Buffalo area`,
            pay: price || extractPayRate(title + ' ' + description),
            link: link,
            postedAt: dateStr ? new Date(dateStr).toLocaleDateString() : 'Recent',
            tags: [feed.category, 'Buffalo NY', 'Local'].filter(Boolean),
            category: detectCategory(combinedText),
            fastPay: isFastPay,
            fastPayKeywords: keywords,
          };

          callback(opportunity);
          totalFound++;
          await delay(20);
        } catch (err) {
          console.error('Error parsing Craigslist item:', err);
          continue;
        }
      }

      await delay(500); // Rate limit between feeds
    } catch (error: any) {
      // Craigslist actively blocks automated scraping with 403 errors
      if (error.response?.status === 403) {
        console.warn(`Craigslist ${feed.category}: Blocked by anti-scraping (403). This is common.`);
      } else {
        console.error(`Craigslist ${feed.category} error:`, error.message);
      }
      // Don't throw - continue with other feeds
    }
  }

  if (totalFound === 0) {
    console.warn('Craigslist: No results found (may be blocked by anti-scraping measures). Users can visit https://buffalo.craigslist.org directly.');
  } else {
    console.log(`Craigslist: Total ${totalFound} opportunities found`);
  }
}
