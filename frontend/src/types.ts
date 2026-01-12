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

// Local job sources - Buffalo, NY (3 working)
export const LOCAL_SOURCES = [
  { id: 'linkedin', name: 'LinkedIn', description: 'Professional network' },
  { id: 'craigslist', name: 'Craigslist', description: 'Buffalo jobs & gigs' },
  { id: 'talent', name: 'Talent.com', description: 'Job aggregator' },
] as const;

// All sources combined
export const SOURCES = [...REMOTE_SOURCES, ...LOCAL_SOURCES];

// Buffalo NY area locations
export const BUFFALO_LOCATIONS = [
  { id: 'buffalo', name: 'Buffalo, NY', label: 'Buffalo' },
  { id: 'cheektowaga', name: 'Cheektowaga, NY', label: 'Cheektowaga' },
  { id: 'williamsville', name: 'Williamsville, NY', label: 'Williamsville' },
  { id: 'amherst', name: 'Amherst, NY', label: 'Amherst' },
  { id: 'depew', name: 'Depew, NY', label: 'Depew' },
  { id: 'tonawanda', name: 'Tonawanda, NY', label: 'Tonawanda' },
  { id: 'kenmore', name: 'Kenmore, NY', label: 'Kenmore' },
  { id: 'lackawanna', name: 'Lackawanna, NY', label: 'Lackawanna' },
] as const;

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
];
