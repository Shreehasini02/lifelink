import assert from 'node:assert/strict';

const base = process.env.LIFELINK_API_URL || 'http://127.0.0.1:4000';
const checks = [
  ['/api/health', body => assert.equal(body.status, 'ok')],
  ['/api/impact', body => {
    for (const key of ['donors', 'hospitals', 'fulfilled', 'coordinated']) assert.ok(Number.isInteger(body[key]) && body[key] >= 0, key);
  }],
  ['/api/institutions', body => {
    assert.ok(Array.isArray(body));
    for (const item of body) assert.ok(item.id && item.name && item.type);
  }],
  ['/api/blood/inventory', body => {
    assert.ok(Array.isArray(body));
    for (const item of body) assert.ok(item.hospital?.name && Number.isInteger(item.units) && item.units >= 0);
  }],
  ['/api/analytics/summary', body => {
    assert.equal(body.periodDays, 30);
    assert.ok(body.blood && body.donation);
  }]
];
let failed = false;
for (const [path, check] of checks) {
  try {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200);
    check(await response.json());
    console.log('PASS', path);
  } catch (error) {
    failed = true;
    console.error('FAIL', path, error.message);
  }
}
if (failed) process.exitCode = 1;
