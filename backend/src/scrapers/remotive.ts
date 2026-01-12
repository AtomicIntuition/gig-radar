import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const REMOTIVE_API = 'https://remotive.com/api/remote-jobs';
const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  company_logo?: string;
  category: string;
  tags: string[];
  job_type: string;
  publication_date: string;
  candidate_required_location: string;
  salary?: string;
  description: string;
}

interface RemotiveResponse {
  'job-count': number;
  jobs: RemotiveJob[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function scrapeRemotive(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    const response = await axios.get<RemotiveResponse>(REMOTIVE_API, {
      params: { search: query },
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    });

    const jobs = response.data.jobs || [];

    for (const job of jobs.slice(0, 50)) {
      const description = stripHtml(job.description);
      const combinedText = `${job.title} ${description} ${job.tags?.join(' ') || ''}`;
      const { isFastPay, keywords } = detectFastPay(combinedText);

      const opportunity: Opportunity = {
        id: generateId(),
        source: 'Remotive',
        title: `${job.title} @ ${job.company_name}`,
        description: description.slice(0, 500),
        pay: job.salary || extractPayRate(description),
        link: job.url,
        postedAt: job.publication_date,
        tags: job.tags || [],
        category: detectCategory(combinedText),
        fastPay: isFastPay,
        fastPayKeywords: keywords,
      };

      callback(opportunity);
      await delay(50); // Small delay to not overwhelm the frontend
    }

    await delay(RATE_LIMIT_MS);
  } catch (error) {
    console.error('Remotive scraper error:', error);
    throw error;
  }
}
