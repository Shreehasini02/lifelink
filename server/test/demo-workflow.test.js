import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoWorkflow } from '../src/demo-workflow.js';

test('fictional case moves from intake to doctor review and admin metrics', () => {
  let time = 1000;
  const demo = createDemoWorkflow({ now: () => time });
  const c = demo.create({ type: 'TISSUE', city: 'Bengaluru', priority: 'URGENT' });
  assert.equal(c.hospitalId, 'BLR-1');
  time += 5000;
  demo.advance(c.id, 'ACKNOWLEDGED');
  demo.advance(c.id, 'IN_PROGRESS');
  demo.advance(c.id, 'CLOSED');
  assert.equal(demo.snapshot().metrics.unresolved, 0);
  assert.equal(demo.snapshot().metrics.averageResponseSeconds, 5);
});
test('unacknowledged demo case escalates to the next centre', () => {
  let time = 0;
  const demo = createDemoWorkflow({ now: () => time, delay: 30000 });
  demo.create({ type: 'ORGAN', city: 'Bengaluru', priority: 'CRITICAL' });
  time = 30000;
  assert.equal(demo.snapshot().cases[0].hospitalId, 'BLR-2');
  time = 60000;
  assert.equal(demo.snapshot().cases[0].status, 'NEEDS_REVIEW');
});
test('invalid demo inputs and transitions are rejected', () => {
  const demo = createDemoWorkflow();
  assert.throws(() => demo.create({ type: 'ORGAN', city: 'Unknown', priority: 'URGENT' }));
  const c = demo.create({ type: 'BLOOD', city: 'Pune', priority: 'URGENT', bloodGroup: 'O+', units: 2 });
  assert.throws(() => demo.advance(c.id, 'CLOSED'));
});
