export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'won';

export type Lead = {
  id: string;
  name: string;
  title: string;
  company: string;
  email: string;
  phone?: string;
  location: string;
  industry: string;
  score: number;
  verified: 'verified' | 'catch-all' | 'unknown';
  status: LeadStatus;
  source: string;
  linkedinUrl?: string;
  avatarColor: string;
  tags: string[];
  notes?: string;
};

export type MetricCard = {
  label: string;
  value: string;
  delta: string;
  tone: 'primary' | 'success' | 'warning' | 'cyan';
};
