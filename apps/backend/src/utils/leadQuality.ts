/**
 * Lead quality, normalization, deduplication and scoring helpers.
 * Single source of truth used by the scraper pipeline and the controller.
 */

export const BLOCKED_DOMAINS = new Set([
  'wikipedia.org', 'linkedin.com', 'youtube.com', 'forbes.com', 'bloomberg.com',
  'cnn.com', 'bbc.com', 'reddit.com', 'github.com', 'indeed.com', 'glassdoor.com',
  'crunchbase.com', 'angel.co', 'techcrunch.com', 'theverge.com', 'wired.com',
  // Mega-enterprise and big-tech domains: these companies are not SMB prospects.
  'google.com', 'microsoft.com', 'apple.com', 'amazon.com', 'facebook.com', 'meta.com',
  'netflix.com', 'nvidia.com', 'intel.com', 'ibm.com', 'oracle.com', 'adobe.com',
  'salesforce.com', 'stripe.com', 'shopify.com', 'airbnb.com', 'uber.com', 'lyft.com',
  'x.com', 'twitter.com', 'tiktok.com', 'snapchat.com', 'whatsapp.com', 'telegram.org',
  'openai.com', 'anthropic.com', 'deepmind.com', 'tesla.com', 'spacex.com',
  'ycombinator.com', 'figma.com', 'databricks.com', 'slack.com', 'zoom.us',
  'hubspot.com', 'canva.com', 'atlassian.com', 'sap.com', 'dell.com', 'hp.com',
  'samsung.com', 'sony.com', 'disney.com', 'nike.com', 'starbucks.com', 'mcdonalds.com',
  'gatesfoundation.org', 'vercel.com', 'rippling.com', 'vaynermedia.com', 'greylock.com',
  'scale.com', 'box.com', 'paloaltonetworks.com', 'crowdstrike.com',
]);

export const BLOCKED_KEYWORDS = [
  'celebrity', 'influencer', 'mega', 'fortune 500', 'fortine 500',
  'government', 'gov', 'university', 'college', 'news', 'media',
  'aggregator', 'directory', 'listing', 'jobs', 'career',
  'politician', 'public figure', 'artist', 'musician', 'actor',
];

export const BLOCKED_NAMES = new Set([
  'bill gates', 'elon musk', 'satya nadella', 'jeff bezos', 'mark zuckerberg',
  'tim cook', 'sundar pichai', 'jensen huang', 'sam altman', 'paul graham',
  'vitalik buterin', 'jack dorsey', 'larry page', 'sergey brin', 'warren buffett',
  'marc benioff', 'demis hassabis', 'brian chesky', 'alexandr wang', 'patrick collison',
  'melanie perkins', 'dario amodei', 'reid hoffman', 'aaron levie', 'nikesh arora',
  'george kurtz', 'guillermo rauch', 'pieter levels', 'elena rostova', 'michael chen',
  'dylan field', 'ali ghodsi', 'stewart butterfield', 'shantanu narayen', 'tobias lütke',
  'parker conrad', 'gary vaynerchuk', 'larry ellison', 'michael dell', 'michael sa dell',
  'rupert murdoch', 'oprah winfrey', 'richard branson', 'ray dalio', 'ken griffin',
  'steve ballmer', 'eric schmidt', 'susanne weng', 'susan wojcicki', 'yann lecun',
  'geoffrey hinton', 'andrej karpathy', 'fei fei li', 'elon reeve musk', 'bill henry gates',
]);

export const SMB_MAX_SIZE = 200;

export function normalizeEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : null;
}

export function normalizeDomain(domainOrUrl: string | null | undefined): string | null {
  if (!domainOrUrl) return null;
  let s = domainOrUrl.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, '').replace(/^www\./, '');
  s = s.split('/')[0].split('?')[0].split('#')[0];
  if (!s || !s.includes('.')) return null;
  return s;
}

export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return `+${digits}`;
}

export function isBlockedLead(input: {
  name?: string | null;
  company?: string | null;
  domain?: string | null;
  url?: string | null;
  companySize?: string | null;
  sourcePlatform?: string | null;
}): boolean {
  const domain = normalizeDomain(input.domain || input.url);
  if (domain) {
    const root = domain.split('.').slice(-2).join('.');
    if (BLOCKED_DOMAINS.has(domain) || BLOCKED_DOMAINS.has(root)) return true;
    if (domain.endsWith('.gov') || domain.endsWith('.edu') || domain.endsWith('.mil')) return true;
  }
  const text = `${input.name ?? ''} ${input.company ?? ''}`.toLowerCase();
  for (const kw of BLOCKED_KEYWORDS) {
    if (text.includes(kw)) return true;
  }
  // mega-enterprise size guard
  const size = (input.companySize || '').toLowerCase();
  if (size.includes('500+') || size.includes('enterprise') || size.includes('fortune')) return true;
  // high-profile individual names (celebrity/CEO/billionaire blocklist)
  const nameLower = (input.name ?? '').toLowerCase().trim();
  if (nameLower && BLOCKED_NAMES.has(nameLower)) return true;

  return false;
}

export function scoreLead(input: {
  hasEmail: boolean;
  hasPhone: boolean;
  hasWebsite: boolean;
  socialOnlyWebsite: boolean;
  nicheMatch: boolean;
  isSmb: boolean;
  negativeSignals: number;
}): number {
  let score = 0;
  if (input.nicheMatch) score += 30;
  if (input.hasEmail) score += 20;
  if (input.hasPhone) score += 15;
  if (input.isSmb) score += 20;
  if (!input.hasWebsite || input.socialOnlyWebsite) score += 15; // HOT gap
  score -= input.negativeSignals * 10;
  return Math.max(0, Math.min(100, score));
}

export function tierFromScore(score: number): 'HOT' | 'WARM' | 'SKIP' {
  if (score >= 80) return 'HOT';
  if (score >= 50) return 'WARM';
  return 'SKIP';
}

export interface DedupKey {
  email?: string | null;
  domain?: string | null;
  url?: string | null;
  phone?: string | null;
}

export function dedupKeyOf(input: DedupKey): string {
  const email = normalizeEmail(input.email ?? undefined);
  const domain = normalizeDomain(input.domain ?? input.url);
  const phone = normalizePhone(input.phone ?? undefined);
  const url = (input.url || '').toLowerCase().trim();
  if (email) return `email:${email}`;
  if (domain) return `domain:${domain}`;
  if (phone) return `phone:${phone}`;
  if (url) return `url:${url}`;
  return `none:${Math.random()}`;
}

export function dedupeBatch<T extends DedupKey>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = dedupKeyOf(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function isSocialOnlyWebsite(url: string | null | undefined): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return /facebook\.com|instagram\.com|linktr\.ee|linktree|tiktok\.com|twitter\.com|x\.com/.test(lower);
}

export function hasRealWebsite(url: string | null | undefined): boolean {
  if (!url) return false;
  const domain = normalizeDomain(url);
  if (!domain) return false;
  if (isSocialOnlyWebsite(url)) return false;
  return true;
}
