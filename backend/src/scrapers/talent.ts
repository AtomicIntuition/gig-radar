import axios from 'axios';
import * as cheerio from 'cheerio';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

// Talent.com (formerly Neuvoo) - major job aggregator
const TALENT_URL = 'https://www.talent.com/jobs';

const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export async function scrapeTalent(
  query: string,
  callback: OpportunityCallback,
  location?: string
): Promise<void> {
  const searchLocation = location || 'Buffalo, NY';

  try {
    const response = await axios.get(TALENT_URL, {
      params: {
        k: query,
        l: searchLocation,
      },
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);

    // Talent.com uses data-testid for job cards
    const jobCards = $('[data-testid^="jobcard-container-"]').toArray();

    console.log(`Talent.com: Found ${jobCards.length} job cards for "${query}" in "${searchLocation}"`);

    for (const card of jobCards.slice(0, 30)) {
      try {
        const $card = $(card);

        // Find the link and title within the card
        const $link = $card.find('a[href*="/view/"]').first();
        const link = $link.attr('href');
        let rawTitle = $link.text().trim() || $card.find('h2, h3').first().text().trim();

        // Clean up the title - extract just the job title before @ or company name
        // Format is usually: "Job Title @ Company Name Location..."
        const titleMatch = rawTitle.match(/^([^@]+?)(?:\s+@|\s+[A-Z][a-z]+\s*,)/);
        const title = titleMatch ? titleMatch[1].trim() : rawTitle.split(/\s{2,}/)[0].trim();

        // Extract company name from title if present
        const companyMatch = rawTitle.match(/@\s*([^@\n]+?)(?:Buffalo|Full-time|Part-time|\n|$)/);
        const company = companyMatch ? companyMatch[1].trim() : '';

        // Find salary
        const salary = $card.text().match(/\$[\d,]+(?:\s*-\s*\$[\d,]+)?(?:\/(?:hr|hour|yr|year|mo|month|week))?/i)?.[0] || '';

        // Find location
        const locationText = $card.find('[data-testid*="location"]').text().trim() ||
                            searchLocation;

        if (!title || title.length < 3) continue;

        const fullLink = link?.startsWith('http') ? link :
                        link ? `https://www.talent.com${link}` :
                        `https://www.talent.com/jobs?k=${encodeURIComponent(title)}&l=${encodeURIComponent(searchLocation)}`;

        const combinedText = `${title} ${company}`;
        const { isFastPay, keywords } = detectFastPay(combinedText);

        const opportunity: Opportunity = {
          id: generateId(),
          source: 'Talent.com',
          title: company ? `${title} @ ${company}` : title,
          description: `${title} position${company ? ` at ${company}` : ''} in ${locationText}`,
          pay: salary || undefined,
          link: fullLink,
          postedAt: 'Recent',
          tags: [locationText, 'Local'].filter(Boolean),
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
    console.error('Talent.com error:', error.message);
    throw new Error(`Talent.com scraper failed: ${error.message}`);
  }
}
