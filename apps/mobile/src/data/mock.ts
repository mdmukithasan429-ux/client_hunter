import { Lead, MetricCard } from '../types';

export const metrics: MetricCard[] = [
  { label: 'Total Leads', value: '24.8M', delta: '+12.4%', tone: 'primary' },
  { label: 'Verified', value: '99.4%', delta: '+0.8%', tone: 'success' },
  { label: 'Reply Rate', value: '18.2%', delta: '+3.1%', tone: 'warning' },
  { label: 'Pipeline', value: '$1.2M', delta: '+7.5%', tone: 'cyan' },
];

export const leads: Lead[] = [
  {
    id: '1',
    name: 'Sarah Chen',
    title: 'VP Marketing',
    company: 'CloudNova',
    email: 'sarah.chen@cloudnova.io',
    location: 'San Francisco, CA',
    industry: 'SaaS',
    score: 98,
    verified: 'verified',
    status: 'qualified',
    source: 'LinkedIn',
    linkedinUrl: 'https://www.linkedin.com',
    avatarColor: '#6366F1',
    tags: ['High Intent', 'Series B'],
    notes: 'Scaling demand gen team; strong fit for outbound automation.'
  },
  {
    id: '2',
    name: 'James Rodriguez',
    title: 'Head of Sales',
    company: 'FinEdge',
    email: 'j.rodriguez@finedge.com',
    location: 'New York, NY',
    industry: 'Fintech',
    score: 91,
    verified: 'catch-all',
    status: 'contacted',
    source: 'Apollo',
    avatarColor: '#EC4899',
    tags: ['Hiring', 'RevOps'],
    notes: 'Asked for pricing and integration details.'
  },
  {
    id: '3',
    name: 'Aisha Khan',
    title: 'Founder & CEO',
    company: 'DataSprint AI',
    email: 'aisha@dataprint.ai',
    location: 'Austin, TX',
    industry: 'AI & ML',
    score: 96,
    verified: 'verified',
    status: 'new',
    source: 'LinkedIn',
    avatarColor: '#06B6D4',
    tags: ['Founder', 'AI'],
    notes: 'Recently launched new product; good timing for outreach.'
  },
  {
    id: '4',
    name: 'Marcus Thorne',
    title: 'CTO',
    company: 'SecureStack',
    email: 'mthorne@securestack.dev',
    location: 'Seattle, WA',
    industry: 'Cybersecurity',
    score: 94,
    verified: 'verified',
    status: 'qualified',
    source: 'PDL',
    avatarColor: '#F59E0B',
    tags: ['Enterprise', 'Security'],
    notes: 'Evaluating tools for sales intelligence and enrichment.'
  },
  {
    id: '5',
    name: 'Emily Park',
    title: 'Growth Lead',
    company: 'ShopLift',
    email: 'emily.park@shoplift.co',
    location: 'Los Angeles, CA',
    industry: 'E-Commerce',
    score: 87,
    verified: 'unknown',
    status: 'new',
    source: 'Web',
    avatarColor: '#10B981',
    tags: ['E-Commerce', 'SMB'],
    notes: 'Potential fit for SMB prospecting workflow.'
  }
];
