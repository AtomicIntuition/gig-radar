export interface Opportunity {
  id: string;
  source: string;
  title: string;
  description: string;
  pay?: string;
  payType?: 'hourly' | 'fixed' | 'daily' | 'weekly' | 'monthly' | 'unknown';
  timeline?: string;
  link: string;
  postedAt?: string;
  tags: string[];
  category: OpportunityCategory;
  fastPay: boolean;
  fastPayKeywords: string[];
}

export type OpportunityCategory =
  | 'freelance'
  | 'micro-task'
  | 'gig'
  | 'remote-job'
  | 'survey'
  | 'creative'
  | 'tech'
  | 'writing'
  | 'customer-service'
  | 'data-entry'
  | 'other';

export type OpportunityCallback = (opportunity: Opportunity) => void;

// Fast pay detection keywords
export const FAST_PAY_KEYWORDS = [
  'immediate', 'same day', 'same-day', 'instant', 'instant pay', 'paypal',
  'venmo', 'cashapp', 'cash app', 'daily pay', 'paid daily', 'pays immediately',
  'quick pay', 'within 7 days', 'within a week', 'paid upon completion',
  'instant payout', 'paid immediately', 'weekly pay', 'payment on completion',
  'zelle', 'crypto', 'bitcoin', 'fast payment', 'direct deposit'
];

// Category detection keywords
export const CATEGORY_KEYWORDS: Record<OpportunityCategory, string[]> = {
  'freelance': ['freelance', 'contract', 'contractor', 'self-employed', 'independent'],
  'micro-task': ['micro task', 'microtask', 'small task', 'quick task', 'simple task', 'mturk', 'clickworker'],
  'gig': ['gig', 'one-time', 'short-term', 'temporary', 'temp'],
  'remote-job': ['remote', 'work from home', 'wfh', 'telecommute', 'distributed'],
  'survey': ['survey', 'questionnaire', 'research study', 'user testing', 'usability'],
  'creative': ['design', 'designer', 'creative', 'art', 'artist', 'illustration', 'graphic', 'ui', 'ux', 'video', 'animation', 'photography'],
  'tech': ['developer', 'programming', 'software', 'engineer', 'coding', 'web dev', 'mobile dev', 'frontend', 'backend', 'fullstack', 'devops', 'data science', 'machine learning', 'ai'],
  'writing': ['writing', 'writer', 'content', 'copywriting', 'copywriter', 'blog', 'article', 'editor', 'editing', 'proofreading', 'transcription', 'translation'],
  'customer-service': ['customer service', 'customer support', 'support agent', 'chat support', 'phone support', 'virtual assistant', 'va', 'admin'],
  'data-entry': ['data entry', 'typing', 'spreadsheet', 'excel', 'administrative', 'clerical'],
  'other': []
};

export function detectFastPay(text: string): { isFastPay: boolean; keywords: string[] } {
  const textLower = text.toLowerCase();
  const matched = FAST_PAY_KEYWORDS.filter(kw => textLower.includes(kw));
  return { isFastPay: matched.length > 0, keywords: matched };
}

export function detectCategory(text: string): OpportunityCategory {
  const textLower = text.toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (category === 'other') continue;
    for (const keyword of keywords) {
      if (textLower.includes(keyword)) {
        return category as OpportunityCategory;
      }
    }
  }

  return 'other';
}

export function extractPayRate(text: string): string | undefined {
  if (!text) return undefined;

  // Match various pay patterns
  const patterns = [
    /\$\s?\d{1,6}(?:[.,]\d{1,2})?(?:\s*[-–]\s*\$?\d{1,6}(?:[.,]\d{1,2})?)?(?:\s*\/\s*(?:hr|hour|day|week|month|project|task))?/gi,
    /(?:pay|paying|pays|rate|budget|compensation|salary)[:\s]+\$?\d{1,6}(?:[.,]\d{1,2})?(?:\s*[-–]\s*\$?\d{1,6})?/gi,
    /[£€]\s?\d{1,6}(?:[.,]\d{1,2})?(?:\s*\/\s*(?:hr|hour|day|week|month))?/gi,
    /\d{1,6}(?:[.,]\d{1,2})?\s*(?:usd|eur|gbp)/gi,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0].trim();
    }
  }

  return undefined;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
