import test from 'node:test';
import assert from 'node:assert/strict';
import { escalationDelayMs, escalateUnacknowledged } from '../src/escalation.js';
import { coordinationAnalytics } from '../src/analytics.js';

test('escalation delay uses a bounded configurable default', () => {
  assert.equal(escalationDelayMs('60'), 60000);
  assert.equal(escalationDelayMs('invalid'), 300000);
  assert.equal(escalationDelayMs('1'), 300000);
});
test('unacknowledged enquiries route to a new institution after the delay', async () => {
  let hospitalQuery, update;
  const now = new Date('2026-01-01T00:10:00Z');
  const db = {
    bloodRequest: { findMany: async () => [] },
    donationEnquiry: { findMany: async () => [{ id: 'c', hospitalId: 'old', city: 'Pune' }] },
    routingAttempt: { findMany: async () => [{ hospitalId: 'old', routedAt: new Date('2026-01-01T00:00:00Z') }] },
    hospital: { findMany: async q => { hospitalQuery = q; return [{ id: 'new', staff: [{ userId: 'u' }] }]; } },
    $transaction: async fn => fn({
      donationEnquiry: { updateMany: async q => { update = q; return { count: 1 }; } },
      routingAttempt: { create: async () => {} }, caseStatusHistory: { create: async () => {} },
      notification: { createMany: async () => {} }
    })
  };
  assert.equal(await escalateUnacknowledged(db, now, 300000), 1);
  assert.deepEqual(hospitalQuery.where.id.notIn, ['old']);
  assert.equal(update.where.hospitalId, 'old');
  assert.equal(update.data.hospitalId, 'new');
});
test('analytics calculate first acknowledgement response time and unresolved counts', async () => {
  const createdAt = new Date('2026-01-01T00:00:00Z');
  const db = {
    bloodRequest: { findMany: async () => [{ id: 'b', createdAt, status: 'ROUTED' }] },
    donationEnquiry: { findMany: async () => [{ id: 'd', createdAt, status: 'CLOSED' }] },
    caseStatusHistory: { findMany: async () => [{ caseType: 'DONATION', caseId: 'd', createdAt: new Date('2026-01-01T00:04:00Z') }] },
    hospital: { count: async () => 0 }
  };
  const result = await coordinationAnalytics(db, new Date('2026-01-02T00:00:00Z'));
  assert.equal(result.blood.unresolved, 1);
  assert.equal(result.donation.unresolved, 0);
  assert.equal(result.donation.averageResponseMinutes, 4);
});
