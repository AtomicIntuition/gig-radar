import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const ARBEITNOW_API = 'https://www.arbeitnow.com/api/job-board-api';
const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

interface ArbeitnowJob {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags: string[];
  job_types: string[];
  location: string;
  created_at: number;
}

interface ArbeitnowResponse {
  data: ArbeitnowJob[];
  links: {
    first: string;
    last: string;
    next: string | null;
    prev: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    path: string;
    per_page: number;
    to: number;
    total: number;
    terms: string;
    info: string;
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function scrapeArbeitnow(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    const response = await axios.get<ArbeitnowResponse>(ARBEITNOW_API, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    });

    const jobs = response.data.data || [];
    const queryLower = query.toLowerCase();

    // Filter by query and remote jobs
    const filteredJobs = jobs.filter(job => {
      const matchesQuery =
        job.title.toLowerCase().includes(queryLower) ||
        job.description.toLowerCase().includes(queryLower) ||
        job.tags.some(t => t.toLowerCase().includes(queryLower));
      return matchesQuery && job.remote;
    });

    for (const job of filteredJobs.slice(0, 40)) {
      const description = stripHtml(job.description);
      const combinedText = `${job.title} ${description} ${job.tags?.join(' ') || ''}`;
      const { isFastPay, keywords } = detectFastPay(combinedText);

      const opportunity: Opportunity = {
        id: generateId(),
        source: 'Arbeitnow',
        title: `${job.title} @ ${job.company_name}`,
        description: description.slice(0, 500),
        pay: extractPayRate(description),
        link: job.url,
        postedAt: new Date(job.created_at * 1000).toLocaleDateString(),
        tags: [...job.tags, ...job.job_types, 'Remote'].filter(Boolean),
        category: detectCategory(combinedText),
        fastPay: isFastPay,
        fastPayKeywords: keywords,
      };

      callback(opportunity);
      await delay(50);
    }

    await delay(RATE_LIMIT_MS);
  } catch (error) {
    console.error('Arbeitnow scraper error:', error);
    throw error;
  }
}
