import { routeBloodRequest } from './blood-routing.js';
import { routeDonationEnquiry } from './donation-routing.js';

export function escalationDelayMs(value = process.env.ESCALATION_SECONDS) {
  const seconds = Number(value ?? 300);
  return Number.isFinite(seconds) && seconds >= 30 && seconds <= 86400 ? seconds * 1000 : 300000;
}
export async function escalateUnacknowledged(db, now = new Date(), delay = escalationDelayMs()) {
  const cutoff = new Date(now.getTime() - delay);
  const [blood, donations] = await Promise.all([
    db.bloodRequest.findMany({ where: { status: 'ROUTED', updatedAt: { lte: cutoff }, expiresAt: { gt: now } },
      select: { id: true, hospitalId: true, requesterId: true, city: true, bloodGroup: true, component: true,
        priority: true, latitude: true, longitude: true, radiusKm: true }, take: 100 }),
    db.donationEnquiry.findMany({ where: { status: 'ROUTED', updatedAt: { lte: cutoff } },
      select: { id: true, hospitalId: true, submitterId: true, city: true, latitude: true, longitude: true }, take: 100 })
  ]);
  let count = 0;
  for (const [type, cases] of [['BLOOD', blood], ['DONATION', donations]]) {
    for (const item of cases) {
      if (!item.hospitalId) continue;
      const attempts = await db.routingAttempt.findMany({
        where: { caseType: type, caseId: item.id }, orderBy: { routedAt: 'desc' }
      });
      if (!attempts.length || attempts[0].routedAt > cutoff) continue;
      const options = { excludedIds: attempts.map(a => a.hospitalId), previousHospitalId: item.hospitalId };
      const result = type === 'BLOOD'
        ? await routeBloodRequest(db, item, item.radiusKm, options)
        : await routeDonationEnquiry(db, item, options);
      if (result) count++;
    }
  }
  return count;
}
