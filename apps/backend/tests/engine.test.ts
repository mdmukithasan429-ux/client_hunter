import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPlatformQuery,
  normalizePlatform,
  parseMultiPlatformResult,
} from '../src/services/scraper.service';

describe('normalizePlatform', () => {
  it('maps known platforms to keys', () => {
    assert.equal(normalizePlatform('LinkedIn').key, 'linkedin');
    assert.equal(normalizePlatform('Twitter / X').key, 'twitter');
    assert.equal(normalizePlatform('x').key, 'twitter');
    assert.equal(normalizePlatform('Custom Domain').key, 'domain');
    assert.equal(normalizePlatform('Apollo').key, 'apollo');
    assert.equal(normalizePlatform(undefined).key, 'linkedin');
  });

  it('does not treat arbitrary strings containing the letter x as Twitter', () => {
    assert.equal(normalizePlatform('Phoenix').key, 'linkedin');
    assert.equal(normalizePlatform('Example').key, 'linkedin');
  });
});

describe('buildPlatformQuery', () => {
  it('adds site operators per platform', () => {
    assert.match(buildPlatformQuery('linkedin', 'VP Sales SaaS'), /site:linkedin\.com\/in\//);
    assert.match(buildPlatformQuery('twitter', 'founder'), /site:x\.com/);
    assert.match(buildPlatformQuery('upwork', 'developer'), /site:upwork\.com/);
    assert.match(buildPlatformQuery('domain', 'agency'), /about us/);
  });

  it('falls back to a default executive query when empty', () => {
    assert.match(buildPlatformQuery('linkedin', '  '), /CEO Founder Technology/);
  });
});

describe('parseMultiPlatformResult honesty', () => {
  const baseItem = {
    title: 'Jane Doe - Chief Technology Officer at Acme Corp | LinkedIn',
    link: 'https://www.linkedin.com/in/janedoe',
    snippet: 'Jane Doe is CTO at Acme. Contact: jane.doe@acmecorp.com for partnerships.',
  };

  it('extracts snippet email and never labels search results VERIFIED', () => {
    const lead = parseMultiPlatformResult(baseItem, 'linkedin', 'CTO SaaS');
    assert.ok(lead);
    assert.equal(lead.email, 'jane.doe@acmecorp.com');
    assert.equal(lead.verificationStatus, 'UNVERIFIED');
  });

  it('never fabricates a phone number when the snippet has none', () => {
    const lead = parseMultiPlatformResult(baseItem, 'linkedin', 'CTO SaaS');
    assert.ok(lead);
    assert.equal(lead.phone, undefined);
  });

  it('extracts a phone only when one appears in the snippet', () => {
    const item = { ...baseItem, snippet: 'Jane Doe, CTO. Call +1 (415) 555-0132 or email jane@acme.com.' };
    const lead = parseMultiPlatformResult(item, 'linkedin', 'CTO');
    assert.ok(lead);
    assert.match(lead.phone ?? '', /415/);
  });

  it('pattern-guessed emails are UNVERIFIED with derived domain from company', () => {
    const item = {
      title: 'John Smith | LinkedIn',
      link: 'https://www.linkedin.com/in/johnsmith',
      snippet: 'John Smith works in enterprise sales leadership.',
    };
    const lead = parseMultiPlatformResult(item, 'linkedin', 'sales');
    assert.ok(lead);
    assert.equal(lead.verificationStatus, 'UNVERIFIED');
    assert.match(lead.email ?? '', /@.+\.com$/);
  });

  it('confidence is deterministic, bounded, and evidence-based', () => {
    const a = parseMultiPlatformResult(baseItem, 'linkedin', 'CTO SaaS');
    const b = parseMultiPlatformResult(baseItem, 'linkedin', 'CTO SaaS');
    assert.ok(a && b);
    assert.equal(a.confidence, b.confidence);
    assert.ok(a.confidence >= 0.6 && a.confidence <= 0.95, `confidence=${a.confidence}`);
  });

  it('leaves companySize/seniority undefined without snippet evidence', () => {
    const item = {
      title: 'Alex Ray - Manager at Beta LLC',
      link: 'https://www.linkedin.com/in/alexray',
      snippet: 'Alex Ray is a manager at Beta.',
    };
    const lead = parseMultiPlatformResult(item, 'linkedin', 'manager');
    assert.ok(lead);
    assert.equal(lead.companySize, undefined);
    assert.equal(lead.seniority, 'Head/Manager');
  });

  it('rejects empty/non-http links', () => {
    assert.equal(parseMultiPlatformResult({ title: 'X', link: '', snippet: '' }, 'linkedin', 'q'), null);
    assert.equal(parseMultiPlatformResult({ title: 'X', link: 'notaurl', snippet: '' }, 'linkedin', 'q'), null);
  });
});
