import test from 'node:test';
import assert from 'node:assert/strict';
import { coordinates, distanceKm, expireBloodRequests } from '../src/blood-utils.js';

test('distance is zero for identical coordinates and approximately 111 km per equatorial degree', () => {
  assert.equal(distanceKm(12.97, 77.59, 12.97, 77.59), 0);
  assert.ok(Math.abs(distanceKm(0, 0, 0, 1) - 111.195) < 0.01);
});
test('coordinates require a complete valid pair', () => {
  assert.equal(coordinates(12.97, 77.59), true);
  assert.equal(coordinates(null, 77), false);
  assert.equal(coordinates(91, 0), false);
  assert.equal(coordinates(0, 181), false);
});
test('expiry only updates active requests whose expiry has passed', async () => {
  const now = new Date('2026-01-01T00:00:00Z');
  let query;
  const db = { bloodRequest: { updateMany: async q => { query = q; return { count: 2 }; } } };
  assert.deepEqual(await expireBloodRequests(db, now), { count: 2 });
  assert.equal(query.data.status, 'EXPIRED');
  assert.equal(query.where.expiresAt.lte, now);
  assert.ok(!query.where.status.in.includes('FULFILLED'));
});
