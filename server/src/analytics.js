export async function coordinationAnalytics(db, now = new Date()) {
  const since = new Date(now.getTime() - 30 * 86400000);
  const [blood, donations, acknowledgements, demo] = await Promise.all([
    db.bloodRequest.findMany({ where: { createdAt: { gte: since } }, select: { id: true, createdAt: true, status: true } }),
    db.donationEnquiry.findMany({ where: { createdAt: { gte: since } }, select: { id: true, createdAt: true, status: true } }),
    db.caseStatusHistory.findMany({ where: { status: 'ACKNOWLEDGED', createdAt: { gte: since } },
      select: { caseType: true, caseId: true, createdAt: true }, orderBy: { createdAt: 'asc' } }),
    db.hospital.count({ where: { registrationNo: { startsWith: 'DEMO-LL-' } } })
  ]);
  const first = new Map();
  for (const a of acknowledgements) {
    const key = a.caseType + ':' + a.caseId;
    if (!first.has(key)) first.set(key, a.createdAt);
  }
  const active = new Set(['SUBMITTED','ROUTED','ACKNOWLEDGED','IN_PROGRESS']);
  function summarize(cases, type) {
    const times = cases.map(c => {
      const ack = first.get(type + ':' + c.id);
      return ack ? (new Date(ack) - new Date(c.createdAt)) / 60000 : null;
    }).filter(t => t !== null && t >= 0);
    return { total: cases.length, unresolved: cases.filter(c => active.has(c.status)).length,
      acknowledged: times.length, averageResponseMinutes: times.length ? Math.round(times.reduce((a,b) => a+b, 0) / times.length * 10) / 10 : null };
  }
  return { periodDays: 30, demoData: demo > 0, blood: summarize(blood, 'BLOOD'), donation: summarize(donations, 'DONATION') };
}
