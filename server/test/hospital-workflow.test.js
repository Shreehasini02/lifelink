import test from 'node:test';
import assert from 'node:assert/strict';
import { routeBloodRequest } from '../src/blood-routing.js';
import { advanceBloodCase } from '../src/case-workflow.js';
import { updateInventory } from '../src/inventory-workflow.js';

test('routing selects a nearby institution with matching stock and creates an alert', async () => {
  let change, notifications, history;
  const db = {
    hospital: { findMany: async () => [
      { id: 'far', latitude: 13.1, longitude: 77.6, staff: [{ userId: 'a' }], inventory: [{ units: 5 }] },
      { id: 'near', latitude: 12.97, longitude: 77.59, staff: [{ userId: 'b' }], inventory: [{ units: 2 }] },
      { id: 'empty', latitude: 12.97, longitude: 77.59, staff: [{ userId: 'c' }], inventory: [] }
    ] },
    $transaction: async fn => fn({
      routingAttempt: { create: async () => {} },
      bloodRequest: { updateMany: async q => { change = q; return { count: 1 }; } },
      caseStatusHistory: { create: async q => { history = q; } },
      notification: { createMany: async q => { notifications = q; } }
    })
  };
  const result = await routeBloodRequest(db, { id: 'case', latitude: 12.97, longitude: 77.59,
    bloodGroup: 'O_POS', component: 'WHOLE_BLOOD', priority: 'CRITICAL', city: 'Bengaluru' });
  assert.equal(result, 'near');
  assert.equal(change.data.status, 'ROUTED');
  assert.equal(history.data.caseId, 'case');
  assert.equal(notifications.data[0].userId, 'b');
});
test('case progression records history and notifies the requester', async () => {
  let history, notification;
  const db = { $transaction: async fn => fn({
    bloodRequest: { findUnique: async () => ({ hospitalId: 'h', requesterId: 'u', status: 'ROUTED' }),
      updateMany: async () => ({ count: 1 }) },
    caseStatusHistory: { create: async q => { history = q; } },
    notification: { createMany: async q => { notification = q; } }
  }) };
  assert.deepEqual(await advanceBloodCase(db, { caseId: 'c', hospitalId: 'h', actorId: 'staff', status: 'ACKNOWLEDGED' }), { updated: true });
  assert.equal(history.data.status, 'ACKNOWLEDGED');
  assert.equal(notification.data[0].userId, 'u');
  assert.deepEqual(await advanceBloodCase(db, { caseId: 'c', hospitalId: 'h', status: 'FULFILLED' }), { updated: false });
});
test('inventory updates record an audit entry and reject duplicate rows', async () => {
  let audit;
  const db = { $transaction: async fn => fn({
    bloodInventory: { upsert: async q => q.create },
    auditLog: { create: async q => { audit = q; } }
  }) };
  const entry = { bloodGroup: 'O_POS', component: 'PLASMA', units: 5 };
  assert.equal((await updateInventory(db, { hospitalId: 'h', actorId: 'u', entries: [entry] }))[0].units, 5);
  assert.equal(audit.data.action, 'INVENTORY_UPDATED');
  await assert.rejects(updateInventory(db, { hospitalId: 'h', actorId: 'u', entries: [entry, entry] }));
});
