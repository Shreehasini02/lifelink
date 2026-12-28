import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceDonationEnquiry } from '../src/case-workflow.js';
import { routeDonationEnquiry } from '../src/donation-routing.js';

test('donation enquiry progression records coordination history', async () => {
  let history;
  const db = { $transaction: async fn => fn({
    donationEnquiry: { findUnique: async () => ({ hospitalId: 'h', status: 'ROUTED', submitterId: null }),
      updateMany: async () => ({ count: 1 }) },
    caseStatusHistory: { create: async q => { history = q; } }
  }) };
  assert.deepEqual(await advanceDonationEnquiry(db, { caseId: 'c', hospitalId: 'h', actorId: 'u', status: 'ACKNOWLEDGED' }), { updated: true });
  assert.equal(history.data.caseType, 'DONATION');
  assert.deepEqual(await advanceDonationEnquiry(db, { caseId: 'c', hospitalId: 'h', status: 'FULFILLED' }), { updated: false });
});
test('donation routing chooses the nearest eligible transplant centre', async () => {
  let query, notification;
  const db = {
    hospital: { findMany: async q => {
      query = q;
      return [
        { id: 'far', latitude: 13.1, longitude: 77.6, staff: [{ userId: 'a' }] },
        { id: 'near', latitude: 12.97, longitude: 77.59, staff: [{ userId: 'b' }] }
      ];
    } },
    $transaction: async fn => fn({
      routingAttempt: { create: async () => {} },
      donationEnquiry: { updateMany: async () => ({ count: 1 }) },
      caseStatusHistory: { create: async () => {} },
      notification: { createMany: async q => { notification = q; } }
    })
  };
  assert.equal(await routeDonationEnquiry(db, { id: 'c', latitude: 12.97, longitude: 77.59 }), 'near');
  assert.equal(query.where.type, 'TRANSPLANT_CENTRE');
  assert.equal(query.where.verification, 'VERIFIED');
  assert.equal(notification.data[0].userId, 'b');
});
