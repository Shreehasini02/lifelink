import { createInAppNotifications } from './notifications.js';

const nextStatus = {
  ROUTED: ['ACKNOWLEDGED'],
  ACKNOWLEDGED: ['IN_PROGRESS', 'CLOSED'],
  IN_PROGRESS: ['FULFILLED', 'CLOSED']
};
// Internal business operation. A future authenticated coordinator endpoint
// supplies the institution and actor from the signed-in session.
export async function advanceBloodCase(db, { caseId, hospitalId, actorId, status }) {
  return db.$transaction(async tx => {
    const current = await tx.bloodRequest.findUnique({ where: { id: caseId } });
    if (!current || current.hospitalId !== hospitalId || !nextStatus[current.status]?.includes(status)) {
      return { updated: false };
    }
    const result = await tx.bloodRequest.updateMany({
      where: { id: caseId, hospitalId, status: current.status }, data: { status }
    });
    if (!result.count) return { updated: false };
    await tx.caseStatusHistory.create({ data: { caseType: 'BLOOD', caseId, status, actorId } });
    if (current.requesterId) {
      await createInAppNotifications(tx, [current.requesterId], 'Blood request updated',
        'Your blood request status is now ' + status.toLowerCase().replaceAll('_', ' ') + '.');
    }
    return { updated: true };
  });
}

// Coordination statuses only. These transitions never certify donation consent.
export async function advanceDonationEnquiry(db, { caseId, hospitalId, actorId, status }) {
  return db.$transaction(async tx => {
    const current = await tx.donationEnquiry.findUnique({ where: { id: caseId } });
    if (!current || current.hospitalId !== hospitalId || !nextStatus[current.status]?.includes(status)) {
      return { updated: false };
    }
    const result = await tx.donationEnquiry.updateMany({
      where: { id: caseId, hospitalId, status: current.status }, data: { status }
    });
    if (!result.count) return { updated: false };
    await tx.caseStatusHistory.create({ data: { caseType: 'DONATION', caseId, status, actorId } });
    if (current.submitterId) {
      await createInAppNotifications(tx, [current.submitterId], 'Donation enquiry updated',
        'Your coordination enquiry is now ' + status.toLowerCase().replaceAll('_', ' ') + '.');
    }
    return { updated: true };
  });
}
