import { Router } from 'express';
import { coordinates } from './blood-utils.js';
import { routeDonationEnquiry } from './donation-routing.js';

export const coordinationAcknowledgement = 'I request contact from an authorized hospital coordinator and agree to share these details for coordination. This acknowledgement is not medical certification or legal consent to donation.';
const tissueTypes = ['CORNEA','SKIN','BONE','OTHER'];

export function donationRoutes(db) {
  const router = Router();
  router.post('/enquiries', async (req, res) => {
    const { type, tissue, deceased, latitude, longitude } = req.body ?? {};
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const contactEmail = typeof req.body?.contactEmail === 'string' ? req.body.contactEmail.trim().toLowerCase() : '';
    const hasLocation = latitude != null || longitude != null;
    if (!['ORGAN','TISSUE'].includes(type) || typeof deceased !== 'boolean' ||
        (type === 'TISSUE' && !tissueTypes.includes(tissue)) || (type === 'ORGAN' && tissue != null) ||
        city.length < 2 || city.length > 100 || contactEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) ||
        (hasLocation && !coordinates(latitude, longitude)) || req.body?.acknowledged !== true) {
      return res.status(400).json({ error: 'Check the enquiry details and acknowledge the coordination notice.' });
    }
    let enquiry;
    try {
      enquiry = await db.$transaction(async tx => {
        const created = await tx.donationEnquiry.create({
          data: { type, tissue: type === 'TISSUE' ? tissue : null, deceased, city, contactEmail,
            latitude: hasLocation ? latitude : null, longitude: hasLocation ? longitude : null,
            priority: deceased ? 'URGENT' : 'ROUTINE' },
          select: { id: true, city: true, latitude: true, longitude: true }
        });
        await tx.consentRecord.create({ data: { enquiryId: created.id, purpose: 'COORDINATION_ACKNOWLEDGEMENT_V1',
          statement: coordinationAcknowledgement } });
        await tx.caseStatusHistory.create({ data: { caseType: 'DONATION', caseId: created.id, status: 'SUBMITTED' } });
        return created;
      });
    } catch {
      return res.status(503).json({ error: 'Enquiry submission is temporarily unavailable.' });
    }
    let status = 'SUBMITTED';
    try { if (await routeDonationEnquiry(db, enquiry)) status = 'ROUTED'; }
    catch { console.warn('Donation enquiry routing is temporarily unavailable.'); }
    res.status(201).json({ reference: enquiry.id, status });
  });
  return router;
}
