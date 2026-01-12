import axios from 'axios';
import * as cheerio from 'cheerio';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

// WWR has multiple RSS feeds for different categories
const WWR_RSS_FEEDS = [
  'https://weworkremotely.com/categories/remote-programming-jobs.rss',
  'https://weworkremotely.com/categories/remote-design-jobs.rss',
  'https://weworkremotely.com/categories/remote-devops-sysadmin-jobs.rss',
  'https://weworkremotely.com/categories/remote-customer-support-jobs.rss',
  'https://weworkremotely.com/categories/remote-sales-and-marketing-jobs.rss',
  'https://weworkremotely.com/categories/remote-copywriting-jobs.rss',
];

const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 500;

interface RSSItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  category: string;
  region: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRSSItem($: cheerio.CheerioAPI, item: any): RSSItem | null {
  const $item = $(item);
  const title = $item.find('title').text().trim();
  const link = $item.find('link').text().trim();
  const description = $item.find('description').text().trim();
  const pubDate = $item.find('pubDate').text().trim();
  const category = $item.find('category').text().trim();
  const region = $item.find('region').text().trim();

  if (!title || !link) return null;

  return { title, link, description, pubDate, category, region };
}

export async function scrapeWeWorkRemotely(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  const queryLower = query.toLowerCase();
  const seenLinks = new Set<string>();

  for (const feedUrl of WWR_RSS_FEEDS) {
    try {
      const response = await axios.get(feedUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'application/rss+xml, application/xml, text/xml'
        },
        timeout: 15000,
      });

      const $ = cheerio.load(response.data, { xmlMode: true });
      const items = $('item').toArray();

      for (const item of items) {
        const parsed = parseRSSItem($, item);
        if (!parsed || seenLinks.has(parsed.link)) continue;

        const titleLower = parsed.title.toLowerCase();
        const descLower = stripHtml(parsed.description).toLowerCase();

        // Filter by query
        if (!titleLower.includes(queryLower) && !descLower.includes(queryLower)) {
          continue;
        }

        seenLinks.add(parsed.link);

        const description = stripHtml(parsed.description);
        const combinedText = `${parsed.title} ${description} ${parsed.category}`;
        const { isFastPay, keywords } = detectFastPay(combinedText);

        // Extract company from title (format: "Company: Job Title - Region")
        let title = parsed.title;
        let company = '';
        const colonIdx = parsed.title.indexOf(':');
        if (colonIdx > 0) {
          company = parsed.title.substring(0, colonIdx).trim();
          title = parsed.title.substring(colonIdx + 1).trim();
          // Remove " - Full Remote" etc from title
          title = title.replace(/\s*-\s*(Full Remote|Remote|Anywhere).*$/i, '').trim();
        }

        const opportunity: Opportunity = {
          id: generateId(),
          source: 'We Work Remotely',
          title: company ? `${title} @ ${company}` : title,
          description: description.slice(0, 500),
          pay: extractPayRate(description),
          link: parsed.link,
          postedAt: parsed.pubDate ? new Date(parsed.pubDate).toLocaleDateString() : 'Recent',
          tags: [parsed.category, parsed.region, 'Remote'].filter(Boolean),
          category: detectCategory(combinedText),
          fastPay: isFastPay,
          fastPayKeywords: keywords,
        };

        callback(opportunity);
        await delay(30);
      }

      await delay(RATE_LIMIT_MS);
    } catch (error) {
      // Continue to next feed on error
      console.error(`WWR feed error (${feedUrl}):`, error);
    }
  }
}
