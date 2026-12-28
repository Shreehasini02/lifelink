import { Router } from 'express';

export const intentAcknowledgement = 'I wish to record my donation intentions for coordination. This card is not medical certification or legal consent to donation.';
export function donorIntentRoutes(db) {
  const router = Router();
  router.post('/', async (req, res) => {
    const { organ, tissue, acknowledged } = req.body ?? {};
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    if (name.length < 2 || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        city.length < 2 || city.length > 100 || typeof organ !== 'boolean' || typeof tissue !== 'boolean' ||
        (!organ && !tissue) || acknowledged !== true) {
      return res.status(400).json({ error: 'Check the details and acknowledge the card notice.' });
    }
    try {
      const card = await db.$transaction(async tx => {
        const intent = await tx.donorIntent.create({ data: { name, email, city, organ, tissue }, select: { id: true, cardId: true } });
        await tx.consentRecord.create({ data: { donorIntentId: intent.id, purpose: 'DONOR_INTENT_ACKNOWLEDGEMENT_V1',
          statement: intentAcknowledgement } });
        return intent.cardId;
      });
      res.status(201).json({ cardId: card });
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ error: 'A registration could not be created for these details.' });
      res.status(503).json({ error: 'Donor card registration is temporarily unavailable.' });
    }
  });
  return router;
}
