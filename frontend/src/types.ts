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

export interface SearchFilters {
  query: string;
  sources: string[];
  categories: OpportunityCategory[];
  fastPayOnly: boolean;
  minPay?: number;
  location?: string;
}

export interface SearchResult {
  opportunities: Opportunity[];
  totalCount: number;
  sources: { name: string; count: number; status: 'success' | 'error' | 'pending' }[];
}

export interface SourceStatus {
  name: string;
  displayName: string;
  status: 'idle' | 'loading' | 'success' | 'error';
  count: number;
  error?: string;
}

// Remote job sources (9)
export const REMOTE_SOURCES = [
  { id: 'remotive', name: 'Remotive', description: 'Curated remote jobs' },
  { id: 'remoteok', name: 'RemoteOK', description: 'Remote job board' },
  { id: 'weworkremotely', name: 'We Work Remotely', description: 'Premium remote jobs' },
  { id: 'jobicy', name: 'Jobicy', description: 'Remote job listings' },
  { id: 'arbeitnow', name: 'Arbeitnow', description: 'EU & Remote jobs' },
  { id: 'workingnomads', name: 'Working Nomads', description: 'Digital nomad jobs' },
  { id: 'himalayas', name: 'Himalayas', description: 'Remote job search' },
  { id: 'reddit', name: 'Reddit', description: 'r/forhire, r/slavelabour' },
  { id: 'hn', name: 'Hacker News', description: 'Who is Hiring threads' },
] as const;

// Local job sources
export const LOCAL_SOURCES = [
  { id: 'linkedin', name: 'LinkedIn', description: 'Professional network' },
  { id: 'craigslist', name: 'Craigslist', description: 'Local jobs & gigs' },
  { id: 'talent', name: 'Talent.com', description: 'Job aggregator' },
] as const;

// All sources combined
export const SOURCES = [...REMOTE_SOURCES, ...LOCAL_SOURCES];

export const CATEGORIES: { id: OpportunityCategory; label: string; icon: string }[] = [
  { id: 'freelance', label: 'Freelance', icon: '💼' },
  { id: 'micro-task', label: 'Micro Tasks', icon: '⚡' },
  { id: 'gig', label: 'Gigs', icon: '🎯' },
  { id: 'remote-job', label: 'Remote Jobs', icon: '🏠' },
  { id: 'creative', label: 'Creative', icon: '🎨' },
  { id: 'tech', label: 'Tech', icon: '💻' },
  { id: 'writing', label: 'Writing', icon: '✍️' },
  { id: 'customer-service', label: 'Support', icon: '🎧' },
  { id: 'data-entry', label: 'Data Entry', icon: '📊' },
  { id: 'healthcare', label: 'Healthcare', icon: '🏥' },
  { id: 'sales-marketing', label: 'Sales & Marketing', icon: '📈' },
  { id: 'education', label: 'Education', icon: '📚' },
  { id: 'finance-accounting', label: 'Finance', icon: '💰' },
  { id: 'legal', label: 'Legal', icon: '⚖️' },
  { id: 'manufacturing', label: 'Manufacturing', icon: '🏭' },
  { id: 'construction-trades', label: 'Construction', icon: '🔨' },
  { id: 'transportation-delivery', label: 'Transportation', icon: '🚚' },
  { id: 'retail', label: 'Retail', icon: '🛒' },
  { id: 'hospitality-food', label: 'Hospitality', icon: '🍽️' },
  { id: 'real-estate', label: 'Real Estate', icon: '🏘️' },
  { id: 'hr', label: 'Human Resources', icon: '👥' },
  { id: 'project-management', label: 'Project Mgmt', icon: '📋' },
  { id: 'operations-management', label: 'Operations', icon: '⚙️' },
  { id: 'security', label: 'Security', icon: '🛡️' },
  { id: 'cleaning-maintenance', label: 'Cleaning', icon: '🧹' },
  { id: 'warehouse', label: 'Warehouse', icon: '📦' },
  { id: 'consulting', label: 'Consulting', icon: '🤝' },
  { id: 'science-research', label: 'Science', icon: '🔬' },
  { id: 'social-services', label: 'Social Services', icon: '🤲' },
  { id: 'nonprofit', label: 'Nonprofit', icon: '❤️' },
];
