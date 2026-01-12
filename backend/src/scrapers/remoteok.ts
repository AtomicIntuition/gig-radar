import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const REMOTEOK_API = 'https://remoteok.com/api';
const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

interface RemoteOKJob {
  id: string;
  epoch: number;
  date: string;
  company: string;
  company_logo?: string;
  position: string;
  tags: string[];
  logo?: string;
  description?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  url: string;
}

function stripHtml(html: string): string {
  return (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function scrapeRemoteOK(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    const response = await axios.get<RemoteOKJob[]>(REMOTEOK_API, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'application/json',
      },
      timeout: 15000,
    });

    // RemoteOK returns metadata as first item, actual jobs start at index 1
    const jobs = response.data.slice(1);
    const queryLower = query.toLowerCase();

    for (const job of jobs.slice(0, 100)) {
      const description = stripHtml(job.description || '');
      const combinedText = `${job.position} ${description} ${job.tags?.join(' ') || ''} ${job.company}`;

      // Filter by query
      if (queryLower && !combinedText.toLowerCase().includes(queryLower)) {
        continue;
      }

      const { isFastPay, keywords } = detectFastPay(combinedText);

      let pay: string | undefined;
      if (job.salary_min && job.salary_max) {
        pay = `$${job.salary_min.toLocaleString()} - $${job.salary_max.toLocaleString()}`;
      } else if (job.salary_min) {
        pay = `$${job.salary_min.toLocaleString()}+`;
      } else {
        pay = extractPayRate(description);
      }

      const opportunity: Opportunity = {
        id: generateId(),
        source: 'RemoteOK',
        title: `${job.position} @ ${job.company}`,
        description: description.slice(0, 500),
        pay,
        link: job.url || `https://remoteok.com/remote-jobs/${job.id}`,
        postedAt: job.date,
        tags: job.tags || [],
        category: detectCategory(combinedText),
        fastPay: isFastPay,
        fastPayKeywords: keywords,
      };

      callback(opportunity);
      await delay(50);
    }

    await delay(RATE_LIMIT_MS);
  } catch (error) {
    console.error('RemoteOK scraper error:', error);
    throw error;
  }
}
