import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const HIMALAYAS_API = 'https://himalayas.app/jobs/api';
const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

interface HimalayasJob {
  title: string;
  excerpt: string;
  description: string;
  companyName: string;
  companyLogo: string;
  employmentType: string;
  minSalary?: number;
  maxSalary?: number;
  currency?: string;
  seniority: string[];
  locationRestrictions: string[];
  categories: string[];
  parentCategories: string[];
  applicationLink?: string;
  pubDate?: string;
  slug?: string;
}

interface HimalayasResponse {
  jobs: HimalayasJob[];
  totalCount: number;
  offset: number;
  limit: number;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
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

export async function scrapeHimalayas(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    const response = await axios.get<HimalayasResponse>(HIMALAYAS_API, {
      params: {
        limit: 50,
      },
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    });

    const jobs = response.data.jobs || [];
    const queryLower = query.toLowerCase();

    // Filter by query
    const filteredJobs = jobs.filter(job => {
      const text = `${job.title} ${job.excerpt} ${job.description} ${job.categories?.join(' ') || ''}`.toLowerCase();
      return text.includes(queryLower);
    });

    for (const job of filteredJobs.slice(0, 40)) {
      const description = stripHtml(job.excerpt || job.description || '');
      const combinedText = `${job.title} ${description} ${job.categories?.join(' ') || ''} ${job.parentCategories?.join(' ') || ''}`;
      const { isFastPay, keywords } = detectFastPay(combinedText);

      const salary = formatSalary(job.minSalary, job.maxSalary, job.currency);
      const jobUrl = job.applicationLink || `https://himalayas.app/jobs/${job.slug || ''}`;

      const opportunity: Opportunity = {
        id: generateId(),
        source: 'Himalayas',
        title: `${job.title} @ ${job.companyName}`,
        description: description.slice(0, 500),
        pay: salary || extractPayRate(description),
        link: jobUrl,
        postedAt: 'Recent',
        tags: [
          job.employmentType,
          ...(job.seniority || []),
          ...(job.parentCategories || []).slice(0, 2),
          'Remote'
        ].filter(Boolean),
        category: detectCategory(combinedText),
        fastPay: isFastPay,
        fastPayKeywords: keywords,
      };

      callback(opportunity);
      await delay(30);
    }

    await delay(RATE_LIMIT_MS);
  } catch (error) {
    console.error('Himalayas scraper error:', error);
    throw error;
  }
}
