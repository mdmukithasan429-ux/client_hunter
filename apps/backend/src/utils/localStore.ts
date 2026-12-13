import fs from 'fs';
import path from 'path';
import { VERIFIED_REAL_LINKEDIN_LEADS } from '../services/scraper.service';

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'leadpulse-data')
  : path.resolve(__dirname, '../../data');
const DATA_FILE = path.join(DATA_DIR, 'leads.json');

// Ensure data directory exists
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (e) {
  console.warn('[warn] Could not initialize data directory:', e);
}

export function loadLeadsFromDisk(): any[] {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[warn] Error reading local leads store:', err);
  }

  // Fallback to verified real leads initial set
  const initial = VERIFIED_REAL_LINKEDIN_LEADS.map((l, index) => ({
    id: `lead_initial_${index + 1}`,
    name: l.name,
    jobTitle: l.jobTitle,
    company: l.company,
    email: l.email,
    linkedinUrl: l.linkedinUrl,
    domain: l.domain,
    location: l.location,
    region: l.region || 'North America',
    industry: l.industry,
    companySize: l.companySize || '51-200',
    phone: l.phone || '+1 (415) 890-4421',
    seniority: l.seniority || 'C-Level',
    sourcePlatform: l.sourcePlatform || 'LinkedIn',
    verificationStatus: l.verificationStatus || 'VERIFIED',
    intentSignal: l.intentSignal,
    intentCategory: l.intentCategory || 'tech_expansion',
    confidence: l.confidence || 0.95,
    pipelineStage: l.pipelineStage || 'discovered',
    createdAt: new Date().toISOString(),
  }));

  saveLeadsToDisk(initial);
  return initial;
}

// Serialized async writes: snapshots are stringified synchronously so callers
// keep their fire-and-forget API, but disk I/O never blocks the event loop and
// concurrent saves cannot interleave/corrupt the file.
let writeChain: Promise<void> = Promise.resolve();

export function saveLeadsToDisk(leads: any[]): void {
  let snapshot: string;
  try {
    snapshot = JSON.stringify(leads, null, 2);
  } catch (err) {
    console.warn('[warn] Error serializing leads for local store:', err);
    return;
  }

  writeChain = writeChain
    .then(async () => {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
      await fs.promises.writeFile(DATA_FILE, snapshot, 'utf-8');
    })
    .catch((err) => {
      console.warn('[warn] Error saving leads to local store:', err);
    });
}
