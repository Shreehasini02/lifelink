import { coordinates, distanceKm } from './blood-utils.js';
import { createInAppNotifications } from './notifications.js';

export async function routeDonationEnquiry(db, enquiry, { excludedIds = [], previousHospitalId } = {}) {
  const hasLocation = coordinates(enquiry.latitude, enquiry.longitude);
  const hospitals = await db.hospital.findMany({
    where: { verification: 'VERIFIED', type: 'TRANSPLANT_CENTRE', staff: { some: { user: { role: 'HOSPITAL_COORDINATOR' } } },
      ...(excludedIds.length ? { id: { notIn: excludedIds } } : {}),
      ...(hasLocation ? {} : { city: { equals: enquiry.city, mode: 'insensitive' } }) },
    select: { id: true, latitude: true, longitude: true,
      staff: { where: { user: { role: 'HOSPITAL_COORDINATOR' } }, select: { userId: true } } }
  });
  const candidates = hospitals.map(hospital => ({
    hospital, distance: hasLocation && coordinates(hospital.latitude, hospital.longitude)
      ? distanceKm(enquiry.latitude, enquiry.longitude, hospital.latitude, hospital.longitude) : null
  })).filter(item => !hasLocation || item.distance !== null)
    .sort((a,b) => (a.distance ?? 0) - (b.distance ?? 0) || a.hospital.id.localeCompare(b.hospital.id));
  if (!candidates.length) return null;
  const hospital = candidates[0].hospital;
  const routed = await db.$transaction(async tx => {
    const result = await tx.donationEnquiry.updateMany({
      where: { id: enquiry.id, status: previousHospitalId ? 'ROUTED' : 'SUBMITTED',
        ...(previousHospitalId ? { hospitalId: previousHospitalId } : {}) }, data: { hospitalId: hospital.id, status: 'ROUTED' }
    });
    if (!result.count) return false;
    await tx.routingAttempt.create({ data: { caseType: 'DONATION', caseId: enquiry.id, hospitalId: hospital.id } });
    await tx.caseStatusHistory.create({ data: { caseType: 'DONATION', caseId: enquiry.id, status: 'ROUTED' } });
    await createInAppNotifications(tx, hospital.staff.map(staff => staff.userId),
      'Donation enquiry', 'A donation coordination enquiry has been routed to your institution.');
    if (previousHospitalId && enquiry.submitterId) await createInAppNotifications(tx, [enquiry.submitterId],
      'Donation enquiry update', 'Your enquiry was routed to another institution for review.');
    return true;
  });
  return routed ? hospital.id : null;
}
export async function retryUnroutedEnquiries(db) {
  const enquiries = await db.donationEnquiry.findMany({
    where: { status: 'SUBMITTED' }, orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }], take: 100,
    select: { id: true, city: true, latitude: true, longitude: true }
  });
  for (const enquiry of enquiries) await routeDonationEnquiry(db, enquiry);
}
