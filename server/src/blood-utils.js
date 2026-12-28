export function distanceKm(a, b, c, d) {
  const rad = n => n * Math.PI / 180;
  const h = Math.sin(rad(c-a)/2)**2 + Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(rad(d-b)/2)**2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function coordinates(lat, lng) {
  return typeof lat === 'number' && typeof lng === 'number' &&
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}
export async function expireBloodRequests(db, now = new Date()) {
  return db.bloodRequest.updateMany({
    where: { status: { in: ['SUBMITTED','ROUTED','ACKNOWLEDGED','IN_PROGRESS'] }, expiresAt: { lte: now } },
    data: { status: 'EXPIRED' }
  });
}
