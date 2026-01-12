import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 2000; // Reddit has stricter rate limits

interface RedditPost {
  data: {
    id: string;
    title: string;
    selftext: string;
    url: string;
    permalink: string;
    created_utc: number;
    subreddit: string;
    link_flair_text?: string;
    author: string;
  };
}

interface RedditResponse {
  data: {
    children: RedditPost[];
  };
}

// Subreddits for gig work and freelancing
const SUBREDDITS = [
  { name: 'forhire', searchType: 'hiring' },
  { name: 'beermoney', searchType: '' },
  { name: 'slavelabour', searchType: '' },
  { name: 'WorkOnline', searchType: '' },
  { name: 'freelance', searchType: 'hiring' },
];

export async function scrapeReddit(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  for (const subreddit of SUBREDDITS) {
    try {
      // Build search query
      let searchQuery = query;
      if (subreddit.searchType === 'hiring') {
        searchQuery = `[Hiring] ${query}`;
      }

      const url = `https://www.reddit.com/r/${subreddit.name}/search.json`;

      const response = await axios.get<RedditResponse>(url, {
        params: {
          q: searchQuery,
          restrict_sr: '1',
          sort: 'new',
          limit: 30,
          t: 'month', // Last month
        },
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'application/json',
        },
        timeout: 15000,
      });

      const posts = response.data?.data?.children || [];

      for (const post of posts) {
        const { data } = post;

        // Skip non-hiring posts in forhire/freelance
        if (subreddit.searchType === 'hiring') {
          const titleLower = data.title.toLowerCase();
          if (!titleLower.includes('[hiring]') && !titleLower.includes('hiring')) {
            continue;
          }
        }

        const combinedText = `${data.title} ${data.selftext}`;
        const { isFastPay, keywords } = detectFastPay(combinedText);
        const pay = extractPayRate(combinedText);

        // Format the posted date
        const postedDate = new Date(data.created_utc * 1000);
        const postedAt = postedDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });

        const opportunity: Opportunity = {
          id: generateId(),
          source: `Reddit r/${data.subreddit}`,
          title: data.title.replace(/^\[Hiring\]\s*/i, '').trim(),
          description: (data.selftext || 'Click to view full post on Reddit').slice(0, 500),
          pay,
          link: `https://www.reddit.com${data.permalink}`,
          postedAt,
          tags: data.link_flair_text ? [data.link_flair_text] : [],
          category: detectCategory(combinedText),
          fastPay: isFastPay,
          fastPayKeywords: keywords,
        };

        callback(opportunity);
        await delay(50);
      }

      await delay(RATE_LIMIT_MS);
    } catch (error) {
      console.error(`Reddit r/${subreddit.name} scraper error:`, error);
      // Continue with other subreddits even if one fails
    }
  }
}
