import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const JOBICY_API = 'https://jobicy.com/api/v2/remote-jobs';
const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  companyLogo?: string;
  jobIndustry: string[];
  jobType: string[];
  jobGeo: string;
  jobLevel: string;
  jobExcerpt: string;
  jobDescription: string;
  pubDate: string;
  annualSalaryMin?: number;
  annualSalaryMax?: number;
  salaryCurrency?: string;
}

interface JobicyResponse {
  jobCount: number;
  jobs: JobicyJob[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatSalary(min?: number, max?: number, currency?: string): string | undefined {
  if (!min && !max) return undefined;
  const curr = currency || 'USD';
  if (min && max) {
    return `${curr} ${min.toLocaleString()} - ${max.toLocaleString()}/year`;
  }
  if (min) return `${curr} ${min.toLocaleString()}+/year`;
  if (max) return `Up to ${curr} ${max.toLocaleString()}/year`;
  return undefined;
}

export async function scrapeJobicy(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    const response = await axios.get<JobicyResponse>(JOBICY_API, {
      params: {
        count: 50,
        tag: query
      },
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    });

    const jobs = response.data.jobs || [];

    for (const job of jobs.slice(0, 50)) {
      const description = stripHtml(job.jobExcerpt || job.jobDescription || '');
      const combinedText = `${job.jobTitle} ${description} ${job.jobIndustry?.join(' ') || ''}`;
      const { isFastPay, keywords } = detectFastPay(combinedText);

      const salary = formatSalary(job.annualSalaryMin, job.annualSalaryMax, job.salaryCurrency);

      const opportunity: Opportunity = {
        id: generateId(),
        source: 'Jobicy',
        title: `${job.jobTitle} @ ${job.companyName}`,
        description: description.slice(0, 500),
        pay: salary || extractPayRate(description),
        link: job.url,
        postedAt: new Date(job.pubDate).toLocaleDateString(),
        tags: [...(job.jobIndustry || []), ...(job.jobType || []), job.jobGeo].filter(Boolean),
        category: detectCategory(combinedText),
        fastPay: isFastPay,
        fastPayKeywords: keywords,
      };

      callback(opportunity);
      await delay(50);
    }

    await delay(RATE_LIMIT_MS);
  } catch (error) {
    console.error('Jobicy scraper error:', error);
    throw error;
  }
}
