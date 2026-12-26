import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isBlockedLead, dedupeBatch, scoreLead, tierFromScore,
  normalizeDomain, normalizePhone, normalizeEmail,
  isSocialOnlyWebsite, hasRealWebsite,
} from '../src/utils/leadQuality';

describe('leadQuality smoke', () => {
  it('blocks celebrities/enterprises/gov/edu/media', () => {
    const samples = [
      { name: 'Satya Nadella', company: 'Microsoft', domain: 'microsoft.com', companySize: '500+' },
      { name: 'Elon Musk', company: 'X', domain: 'x.com', companySize: '500+' },
      { name: 'Bill Gates', company: 'Foundation', domain: 'gatesfoundation.org', companySize: '500+' },
      { name: 'Foo', company: 'Gov Agency', domain: 'foo.gov', companySize: '1-10' },
      { name: 'Bar', company: 'University', domain: 'bar.edu', companySize: '1-10' },
      { name: 'Baz', company: 'Local Plumber', domain: 'localplumber.com', companySize: '1-10' },
    ];
    const kept = samples.filter((s) => !isBlockedLead(s));
    assert.equal(kept.length, 1);
    assert.equal(kept[0].company, 'Local Plumber');
  });

  it('hard-dedupes batch by email/domain/phone', () => {
    const leads = [
      { email: 'A@X.com ', domain: 'x.com', phone: '1234567890' },
      { email: 'a@x.com', domain: 'x.com', phone: '+1 234 567 890' },
      { email: null, domain: 'y.com', phone: '9876543210' },
    ];
    const ded = dedupeBatch(leads as any);
    assert.equal(ded.length, 2);
  });

  it('scores HOT for no-website SMB with contact', () => {
    const hot = scoreLead({ hasEmail: true, hasPhone: true, hasWebsite: false, socialOnlyWebsite: false, nicheMatch: true, isSmb: true, negativeSignals: 0 });
    assert.equal(tierFromScore(hot), 'HOT');
  });

  it('social-only website flags correctly', () => {
    assert.equal(isSocialOnlyWebsite('https://facebook.com/foo'), true);
    assert.equal(hasRealWebsite('https://facebook.com/foo'), false);
    assert.equal(hasRealWebsite('https://example.com'), true);
  });

  it('normalizes email/domain/phone', () => {
    assert.equal(normalizeEmail('  Foo@Bar.COM '), 'foo@bar.com');
    assert.equal(normalizeDomain('https://www.Foo.com/path?q=1'), 'foo.com');
    assert.equal(normalizePhone('+1 (425) 882-8080'), '+14258828080');
  });
});
