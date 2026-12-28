// Isolated fictional scenario. No production records or contact details enter this store.
export function createDemoWorkflow({ now = Date.now, delay = 30000 } = {}) {
  const institutions = [
    { id: 'BLR-1', name: 'Demo Bengaluru Health Centre', city: 'Bengaluru', transplant: true, status: 'VERIFIED' },
    { id: 'BLR-2', name: 'Demo South Bengaluru Centre', city: 'Bengaluru', transplant: true, status: 'VERIFIED' },
    { id: 'PUN-1', name: 'Demo Pune Medical Centre', city: 'Pune', transplant: true, status: 'VERIFIED' },
    { id: 'BLR-3', name: 'Demo City Blood Bank', city: 'Bengaluru', transplant: false, status: 'PENDING' }
  ];
  const cases = [], audit = [];
  let sequence = 0;
  function log(action, caseId = null) { audit.unshift({ action, caseId, at: now() }); }
  function route(c) {
    const next = institutions.find(h => h.status === 'VERIFIED' && h.city === c.city &&
      (c.type === 'BLOOD' || h.transplant) && !c.attempts.includes(h.id));
    if (!next) return false;
    c.hospitalId = next.id; c.status = 'ROUTED'; c.routedAt = now(); c.attempts.push(next.id);
    log('Routed to ' + next.name, c.id);
    return true;
  }
  function tick() {
    for (const c of cases) {
      if (c.status === 'ROUTED' && now() - c.routedAt >= delay) {
        if (!route(c)) { c.status = 'NEEDS_REVIEW'; log('No further eligible institution', c.id); }
      }
    }
  }
  function create(input) {
    const { type, city, priority, bloodGroup, units } = input ?? {};
    if (!['BLOOD','ORGAN','TISSUE'].includes(type) || !['Bengaluru','Pune'].includes(city) ||
        !['URGENT','CRITICAL'].includes(priority) ||
        (type === 'BLOOD' && (!['A+','A−','B+','B−','AB+','AB−','O+','O−'].includes(bloodGroup) ||
          !Number.isInteger(units) || units < 1 || units > 100))) throw Error('Invalid demo case.');
    const c = { id: 'DEMO-' + (++sequence), type, city, priority,
      ...(type === 'BLOOD' ? { bloodGroup, units } : {}), status: 'SUBMITTED', createdAt: now(), attempts: [] };
    cases.unshift(c); log('Case submitted', c.id); route(c); return c;
  }
  function advance(id, status) {
    const c = cases.find(item => item.id === id);
    const next = { ROUTED: 'ACKNOWLEDGED', ACKNOWLEDGED: 'IN_PROGRESS', IN_PROGRESS: 'CLOSED', NEEDS_REVIEW: 'CLOSED', SUBMITTED: 'CLOSED' };
    if (!c || next[c.status] !== status) throw Error('Invalid case transition.');
    c.status = status;
    if (status === 'ACKNOWLEDGED') c.acknowledgedAt = now();
    log(status, id); return c;
  }
  function verify(id, status) {
    const h = institutions.find(item => item.id === id);
    if (!h || h.status !== 'PENDING' || !['VERIFIED','REJECTED'].includes(status)) throw Error('Invalid institution decision.');
    h.status = status; log('Institution ' + id + ' ' + status); return h;
  }
  function snapshot() {
    tick();
    const answered = cases.filter(c => c.acknowledgedAt != null);
    return structuredClone({ institutions, cases, audit, delay, metrics: {
      total: cases.length, unresolved: cases.filter(c => c.status !== 'CLOSED').length,
      acknowledged: answered.length, averageResponseSeconds: answered.length
        ? Math.round(answered.reduce((sum,c) => sum + (c.acknowledgedAt - c.createdAt)/1000,0)/answered.length) : null
    } });
  }
  return { create, advance, verify, snapshot, tick };
}
