import axios from 'axios';
import * as cheerio from 'cheerio';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

// HN Algolia API for searching
const HN_SEARCH_API = 'https://hn.algolia.com/api/v1/search';

interface HNHit {
  objectID: string;
  title?: string;
  comment_text?: string;
  story_title?: string;
  author: string;
  created_at: string;
  story_url?: string;
  url?: string;
  parent_id?: number;
  story_id?: number;
}

interface HNSearchResponse {
  hits: HNHit[];
}

function stripHtml(html: string): string {
  return (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export async function scrapeHackerNews(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    // Search for "Who is hiring" threads and freelance/remote mentions
    const searchQueries = [
      `"Who is hiring" ${query} remote`,
      `freelancer ${query}`,
      `hiring ${query} remote`,
    ];

    for (const searchQuery of searchQueries) {
      const response = await axios.get<HNSearchResponse>(HN_SEARCH_API, {
        params: {
          query: searchQuery,
          tags: 'comment',
          numericFilters: 'created_at_i>=' + (Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60), // Last 90 days
          hitsPerPage: 30,
        },
        headers: { 'User-Agent': USER_AGENT },
        timeout: 15000,
      });

      const hits = response.data.hits || [];

      for (const hit of hits) {
        const text = stripHtml(hit.comment_text || '');

        // Skip very short comments
        if (text.length < 100) continue;

        // Look for job-related content
        const textLower = text.toLowerCase();
        if (!textLower.includes('hiring') &&
            !textLower.includes('remote') &&
            !textLower.includes('looking for') &&
            !textLower.includes('freelance')) {
          continue;
        }

        const { isFastPay, keywords } = detectFastPay(text);
        const pay = extractPayRate(text);

        // Extract company/title from the beginning of the comment
        const firstLine = text.split(/[.\n]/)[0] || '';
        const title = firstLine.slice(0, 100) || 'HN Job Opportunity';

        const postedDate = new Date(hit.created_at);
        const postedAt = postedDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });

        const opportunity: Opportunity = {
          id: generateId(),
          source: 'Hacker News',
          title: title,
          description: text.slice(0, 500),
          pay,
          link: `https://news.ycombinator.com/item?id=${hit.objectID}`,
          postedAt,
          tags: ['HN', 'Tech'],
          category: detectCategory(text),
          fastPay: isFastPay,
          fastPayKeywords: keywords,
        };

        callback(opportunity);
        await delay(50);
      }

      await delay(RATE_LIMIT_MS);
    }
  } catch (error) {
    console.error('Hacker News scraper error:', error);
    throw error;
  }
}
