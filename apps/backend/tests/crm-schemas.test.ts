import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  bulkLeadSchema,
  createLeadSchema,
  pipelineStageSchema,
  updateLeadSchema,
} from '../src/validations/crm';

describe('pipeline stages', () => {
  it('accepts the four CRM stages', () => {
    for (const stage of ['discovered', 'qualified', 'contacted', 'won']) {
      assert.equal(pipelineStageSchema.parse(stage), stage);
    }
  });

  it('rejects unknown stages', () => {
    assert.throws(() => pipelineStageSchema.parse('lost'));
  });
});

describe('lead schemas', () => {
  it('create requires name and company, userId optional for authenticated callers', () => {
    const parsed = createLeadSchema.parse({ name: 'Jane Doe', company: 'Acme' });
    assert.equal(parsed.name, 'Jane Doe');
    assert.throws(() => createLeadSchema.parse({ company: 'Acme' }));
    assert.throws(() => createLeadSchema.parse({ name: 'Jane Doe' }));
  });

  it('create rejects invalid emails and URLs, accepts empty strings', () => {
    assert.throws(() => createLeadSchema.parse({ name: 'J', company: 'A', email: 'not-an-email' }));
    assert.throws(() => createLeadSchema.parse({ name: 'J', company: 'A', linkedinUrl: 'not-a-url' }));
    const parsed = createLeadSchema.parse({ name: 'J', company: 'A', email: '', linkedinUrl: '' });
    assert.equal(parsed.email, '');
  });

  it('update is fully partial (CRM patch semantics)', () => {
    const parsed = updateLeadSchema.parse({ pipelineStage: 'won', saved: true, notes: 'Called Tue' });
    assert.equal(parsed.pipelineStage, 'won');
    assert.equal(parsed.saved, true);
    assert.throws(() => updateLeadSchema.parse({ pipelineStage: 'closed' }));
  });

  it('confidence is clamped to 0..100 by validation', () => {
    assert.throws(() => createLeadSchema.parse({ name: 'J', company: 'A', confidence: 101 }));
    assert.equal(createLeadSchema.parse({ name: 'J', company: 'A', confidence: 88 }).confidence, 88);
  });
});

describe('bulk lead schema', () => {
  it('stage actions require a stage', () => {
    assert.throws(() => bulkLeadSchema.parse({ ids: ['x'], action: 'stage' }));
    const ok = bulkLeadSchema.parse({ ids: ['x'], action: 'stage', stage: 'qualified' });
    assert.equal(ok.stage, 'qualified');
  });

  it('requires 1..100 ids and a known action', () => {
    assert.throws(() => bulkLeadSchema.parse({ ids: [], action: 'save' }));
    assert.throws(() => bulkLeadSchema.parse({ ids: ['x'], action: 'archive' }));
    assert.equal(bulkLeadSchema.parse({ ids: ['x'], action: 'delete' }).action, 'delete');
  });
});

describe('admin user schemas', () => {
  it('create normalizes email and defaults plan/credits', () => {
    const parsed = adminCreateUserSchema.parse({ email: '  USER@Example.COM ', password: 'password123' });
    assert.equal(parsed.email, 'user@example.com');
    assert.equal(parsed.plan, 'FREE');
    assert.equal(parsed.credits, 0);
    assert.throws(() => adminCreateUserSchema.parse({ email: 'a@example.com', password: 'short' }));
  });

  it('update accepts plan/credits/flags and strips email (login identity is immutable)', () => {
    const parsed = adminUpdateUserSchema.parse({ plan: 'PRO', credits: 42, disabled: true, email: 'new@example.com' });
    assert.equal(parsed.plan, 'PRO');
    assert.equal(parsed.credits, 42);
    assert.equal('email' in parsed, false);
    assert.throws(() => adminUpdateUserSchema.parse({ plan: 'GOLD' }));
  });
});
