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
  | 'healthcare'
  | 'sales-marketing'
  | 'education'
  | 'finance-accounting'
  | 'legal'
  | 'manufacturing'
  | 'construction-trades'
  | 'transportation-delivery'
  | 'retail'
  | 'hospitality-food'
  | 'real-estate'
  | 'hr'
  | 'project-management'
  | 'operations-management'
  | 'security'
  | 'cleaning-maintenance'
  | 'warehouse'
  | 'consulting'
  | 'science-research'
  | 'social-services'
  | 'nonprofit'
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
  'creative': ['design', 'designer', 'creative', 'art', 'artist', 'illustration', 'graphic', 'ui', 'ux', 'video', 'animation', 'photography', 'videography', 'photo editor'],
  'tech': ['developer', 'programming', 'software', 'engineer', 'coding', 'web dev', 'mobile dev', 'frontend', 'backend', 'fullstack', 'devops', 'data science', 'machine learning', 'ai', 'python', 'java', 'javascript', 'react', 'node', 'cloud', 'aws', 'azure', 'cybersecurity', 'network', 'database', 'sql', 'qa', 'testing', 'sysadmin', 'it support', 'helpdesk'],
  'writing': ['writing', 'writer', 'content', 'copywriting', 'copywriter', 'blog', 'article', 'editor', 'editing', 'proofreading', 'transcription', 'translation', 'technical writer', 'journalist', 'seo writer'],
  'customer-service': ['customer service', 'customer support', 'support agent', 'chat support', 'phone support', 'virtual assistant', 'va', 'call center', 'receptionist', 'client relations'],
  'data-entry': ['data entry', 'typing', 'spreadsheet', 'excel', 'administrative', 'clerical', 'office assistant', 'admin assistant'],
  'healthcare': ['nurse', 'nursing', 'rn', 'lpn', 'cna', 'medical', 'healthcare', 'health care', 'doctor', 'physician', 'dental', 'dentist', 'hygienist', 'therapist', 'physical therapy', 'occupational therapy', 'home health', 'caregiver', 'caregiving', 'medical assistant', 'pharmacy', 'pharmacist', 'phlebotomist', 'radiology', 'emergency medical', 'emt', 'paramedic', 'mental health', 'counselor'],
  'sales-marketing': ['sales', 'salesperson', 'sales rep', 'marketing', 'marketer', 'account manager', 'business development', 'inside sales', 'outside sales', 'seo', 'sem', 'social media manager', 'digital marketing', 'brand', 'advertising', 'account executive', 'lead generation'],
  'education': ['teacher', 'teaching', 'tutor', 'tutoring', 'professor', 'instructor', 'education', 'academic', 'curriculum', 'online teaching', 'trainer', 'training specialist', 'coach', 'esl', 'substitute teacher', 'preschool', 'childcare'],
  'finance-accounting': ['accountant', 'accounting', 'bookkeeper', 'bookkeeping', 'finance', 'financial', 'cpa', 'tax', 'auditor', 'payroll', 'accounts payable', 'accounts receivable', 'financial analyst', 'controller', 'cfo', 'banker', 'banking', 'investment', 'insurance'],
  'legal': ['lawyer', 'attorney', 'legal', 'paralegal', 'law', 'legal assistant', 'compliance', 'contract', 'litigation', 'counsel'],
  'manufacturing': ['manufacturing', 'production', 'factory', 'assembly', 'machinist', 'cnc', 'quality control', 'industrial', 'forklift', 'plant', 'welder', 'welding', 'fabrication'],
  'construction-trades': ['construction', 'carpenter', 'carpentry', 'electrician', 'electrical', 'plumber', 'plumbing', 'hvac', 'contractor', 'builder', 'mason', 'roofer', 'roofing', 'painter', 'painting', 'handyman', 'general labor', 'laborer', 'mechanic', 'automotive', 'technician', 'maintenance tech'],
  'transportation-delivery': ['driver', 'driving', 'delivery', 'courier', 'truck driver', 'cdl', 'delivery driver', 'uber', 'lyft', 'doordash', 'instacart', 'rideshare', 'dispatch', 'logistics', 'transportation', 'shipping', 'freight', 'route', 'van driver'],
  'retail': ['retail', 'sales associate', 'cashier', 'store', 'merchandiser', 'merchandising', 'stock', 'stocker', 'inventory', 'store manager', 'assistant manager', 'customer associate', 'sales clerk'],
  'hospitality-food': ['restaurant', 'server', 'waiter', 'waitress', 'bartender', 'barista', 'cook', 'chef', 'kitchen', 'food service', 'hospitality', 'hotel', 'front desk', 'housekeeping', 'catering', 'dishwasher', 'prep cook', 'host', 'hostess', 'busser'],
  'real-estate': ['real estate', 'realtor', 'property', 'property manager', 'leasing', 'broker', 'real estate agent', 'appraiser', 'title', 'escrow'],
  'hr': ['human resources', 'hr', 'recruiter', 'recruiting', 'talent acquisition', 'staffing', 'benefits', 'compensation', 'hr manager', 'hr coordinator', 'employee relations', 'onboarding'],
  'project-management': ['project manager', 'project management', 'program manager', 'pmp', 'agile', 'scrum master', 'product manager', 'product owner', 'portfolio manager'],
  'operations-management': ['operations', 'operations manager', 'general manager', 'supervisor', 'team leader', 'shift manager', 'plant manager', 'facility manager', 'director', 'executive', 'ceo', 'coo', 'vp', 'leadership'],
  'security': ['security', 'security guard', 'security officer', 'loss prevention', 'surveillance', 'patrol'],
  'cleaning-maintenance': ['cleaning', 'cleaner', 'janitor', 'janitorial', 'custodian', 'housekeeping', 'housekeeper', 'maintenance', 'groundskeeper', 'landscape', 'landscaping'],
  'warehouse': ['warehouse', 'picker', 'packer', 'order picker', 'fulfillment', 'distribution', 'warehouse associate', 'material handler', 'inventory clerk', 'receiving', 'shipping clerk'],
  'consulting': ['consultant', 'consulting', 'advisor', 'advisory', 'strategy', 'strategist'],
  'science-research': ['scientist', 'research', 'researcher', 'laboratory', 'lab', 'biology', 'chemistry', 'physics', 'clinical', 'analyst', 'biotech', 'pharmaceutical', 'r&d'],
  'social-services': ['social work', 'social worker', 'case manager', 'case management', 'community', 'youth', 'family services', 'counseling'],
  'nonprofit': ['nonprofit', 'non-profit', 'ngo', 'charity', 'volunteer', 'foundation', 'mission'],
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
