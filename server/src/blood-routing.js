import { coordinates, distanceKm } from './blood-utils.js';
import { createInAppNotifications } from './notifications.js';

// Route only to verified institutions with assigned coordinators.
export async function routeBloodRequest(db, request, radius = request.radiusKm ?? 50, { excludedIds = [], previousHospitalId } = {}) {
  const hasLocation = coordinates(request.latitude, request.longitude);
  const hospitals = await db.hospital.findMany({
    where: { verification: 'VERIFIED', staff: { some: {} },
      ...(excludedIds.length ? { id: { notIn: excludedIds } } : {}),
      ...(hasLocation ? {} : { city: { equals: request.city, mode: 'insensitive' } }) },
    select: { id: true, latitude: true, longitude: true, staff: { select: { userId: true } },
      inventory: { where: { bloodGroup: request.bloodGroup, component: request.component }, select: { units: true } } }
  });
  const candidates = hospitals.map(hospital => ({
    hospital,
    distance: hasLocation && coordinates(hospital.latitude, hospital.longitude)
      ? distanceKm(request.latitude, request.longitude, hospital.latitude, hospital.longitude) : null,
    units: hospital.inventory.reduce((sum, item) => sum + item.units, 0)
  })).filter(item => item.units > 0 && (!hasLocation || (item.distance !== null && item.distance <= radius)))
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0) || b.units - a.units);
  if (!candidates.length) return null;
  const hospital = candidates[0].hospital;
  const routed = await db.$transaction(async tx => {
    const updated = await tx.bloodRequest.updateMany({
      where: { id: request.id, status: previousHospitalId ? 'ROUTED' : 'SUBMITTED',
        ...(previousHospitalId ? { hospitalId: previousHospitalId } : {}) },
      data: { hospitalId: hospital.id, status: 'ROUTED' }
    });
    if (!updated.count) return false;
    await tx.routingAttempt.create({ data: { caseType: 'BLOOD', caseId: request.id, hospitalId: hospital.id } });
    await tx.caseStatusHistory.create({ data: { caseType: 'BLOOD', caseId: request.id, status: 'ROUTED' } });
    await createInAppNotifications(tx, hospital.staff.map(staff => staff.userId),
      request.priority + ' blood request', 'A blood request has been routed to your institution for review.');
    if (previousHospitalId && request.requesterId) await createInAppNotifications(tx, [request.requesterId],
      'Blood request update', 'Your request was routed to another institution for review.');
    return true;
  });
  return routed ? hospital.id : null;
}

export async function retryUnroutedBloodRequests(db) {
  const requests = await db.bloodRequest.findMany({
    where: { status: 'SUBMITTED', expiresAt: { gt: new Date() } },
    orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    take: 100,
    select: { id: true, city: true, bloodGroup: true, component: true, priority: true, latitude: true, longitude: true, radiusKm: true }
  });
  for (const request of requests) await routeBloodRequest(db, request);
}
