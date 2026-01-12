import axios from 'axios';
import * as cheerio from 'cheerio';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

// LinkedIn public jobs API (no login required)
const LINKEDIN_API = 'https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search';

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export async function scrapeLinkedIn(
  query: string,
  callback: OpportunityCallback,
  location?: string
): Promise<void> {
  const searchLocation = location || 'Buffalo, New York';

  try {
    const response = await axios.get(LINKEDIN_API, {
      params: {
        keywords: query,
        location: searchLocation,
        start: 0,
        sortBy: 'DD', // Date descending
      },
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);
    const jobCards = $('.base-card, .job-search-card, .base-search-card').toArray();

    console.log(`LinkedIn: Found ${jobCards.length} job cards for query "${query}" in "${searchLocation}"`);

    for (const card of jobCards.slice(0, 25)) {
      try {
        const $card = $(card);

        const title = $card.find('.base-search-card__title, .job-search-card__title, h3').first().text().trim();
        const company = $card.find('.base-search-card__subtitle, .hidden-nested-link, h4').first().text().trim();
        const locationText = $card.find('.job-search-card__location').first().text().trim();
        const link = $card.find('a.base-card__full-link, a[href*="/jobs/view/"]').first().attr('href');
        const datePosted = $card.find('time').first().attr('datetime') ||
                          $card.find('.job-search-card__listdate').first().attr('datetime') ||
                          $card.find('time').first().text().trim();

        if (!title) continue;

        const fullLink = link || `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(title)}`;
        const combinedText = `${title} ${company}`;
        const { isFastPay, keywords } = detectFastPay(combinedText);

        const opportunity: Opportunity = {
          id: generateId(),
          source: 'LinkedIn',
          title: company ? `${title} @ ${company}` : title,
          description: `${title} position at ${company || 'Company'} in ${locationText || searchLocation}`,
          pay: undefined,
          link: fullLink,
          postedAt: datePosted || 'Recent',
          tags: [locationText || searchLocation, 'Local'].filter(Boolean),
          category: detectCategory(combinedText),
          fastPay: isFastPay,
          fastPayKeywords: keywords,
        };

        callback(opportunity);
        await delay(30);
      } catch {
        continue;
      }
    }
  } catch (error: any) {
    console.error('LinkedIn error:', error.message);
    throw new Error(`LinkedIn scraper failed: ${error.message}`);
  }
}
