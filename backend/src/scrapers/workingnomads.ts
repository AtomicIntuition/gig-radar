import axios from 'axios';
import type { Opportunity, OpportunityCallback } from '../types';
import { detectFastPay, detectCategory, extractPayRate, generateId, delay } from '../types';

const WORKING_NOMADS_API = 'https://www.workingnomads.com/api/exposed_jobs/';
const USER_AGENT = 'GigRadar/1.0 (Job Search Tool)';
const RATE_LIMIT_MS = 1000;

interface WorkingNomadsJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  category_name: string;
  tags: string;
  description: string;
  pub_date: string;
  location: string;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function scrapeWorkingNomads(
  query: string,
  callback: OpportunityCallback
): Promise<void> {
  try {
    const response = await axios.get<WorkingNomadsJob[]>(WORKING_NOMADS_API, {
      headers: { 'User-Agent': USER_AGENT },
      timeout: 15000,
    });

    const jobs = response.data || [];
    const queryLower = query.toLowerCase();

    // Filter by query
    const filteredJobs = jobs.filter(job => {
      return (
        job.title.toLowerCase().includes(queryLower) ||
        job.description.toLowerCase().includes(queryLower) ||
        job.tags.toLowerCase().includes(queryLower) ||
        job.category_name.toLowerCase().includes(queryLower)
      );
    });

    for (const job of filteredJobs.slice(0, 40)) {
      const description = stripHtml(job.description);
      const combinedText = `${job.title} ${description} ${job.tags}`;
      const { isFastPay, keywords } = detectFastPay(combinedText);

      const tags = job.tags ? job.tags.split(',').map(t => t.trim()).filter(Boolean) : [];

      const opportunity: Opportunity = {
        id: generateId(),
        source: 'Working Nomads',
        title: `${job.title} @ ${job.company_name}`,
        description: description.slice(0, 500),
        pay: extractPayRate(description),
        link: job.url,
        postedAt: new Date(job.pub_date).toLocaleDateString(),
        tags: [job.category_name, ...tags, 'Remote'].filter(Boolean),
        category: detectCategory(combinedText),
        fastPay: isFastPay,
        fastPayKeywords: keywords,
      };

      callback(opportunity);
      await delay(50);
    }

    await delay(RATE_LIMIT_MS);
  } catch (error) {
    console.error('Working Nomads scraper error:', error);
    throw error;
  }
}
