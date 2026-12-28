import 'dotenv/config';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { bloodRoutes } from './blood.js';
import { expireBloodRequests } from './blood-utils.js';
import { retryUnroutedBloodRequests } from './blood-routing.js';
import { donationRoutes } from './donation-enquiries.js';
import { retryUnroutedEnquiries } from './donation-routing.js';
import { escalateUnacknowledged } from './escalation.js';
import { donorIntentRoutes } from './donor-intents.js';
import { coordinationAnalytics } from './analytics.js';
import { demoRoutes } from './demo-routes.js';

const app = express();
const prisma = new PrismaClient();
app.disable('x-powered-by');
app.use(express.json());
app.use('/api/blood', bloodRoutes(prisma));
app.use('/api/donations', donationRoutes(prisma));
app.use('/api/demo', demoRoutes());
app.use('/api/donor-intents', donorIntentRoutes(prisma));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/analytics/summary', async (_req, res) => {
  try { res.json(await coordinationAnalytics(prisma)); }
  catch { res.status(503).json({ error: 'Analytics are temporarily unavailable.' }); }
});
app.get('/api/impact', async (_req, res) => {
  try {
    const [donors, hospitals, fulfilled, coordinated, demoInstitutions] = await Promise.all([
      Promise.all([prisma.donor.count(), prisma.bloodDonorRegistration.count()]).then(([a,b]) => a+b),
      prisma.hospital.count({ where: { verification: 'VERIFIED' } }),
      prisma.bloodRequest.count({ where: { status: 'FULFILLED' } }),
      prisma.donationEnquiry.count({ where: { status: { in: ['ACKNOWLEDGED', 'IN_PROGRESS', 'FULFILLED', 'CLOSED'] } } }),
      prisma.hospital.count({ where: { registrationNo: { startsWith: 'DEMO-LL-' } } })
    ]);
    res.json({ donors, hospitals, fulfilled, coordinated, demoData: demoInstitutions > 0 });
  } catch {
    res.status(503).json({ error: 'Impact data is currently unavailable.' });
  }
});
app.get('/api/institutions', async (_req, res) => {
  try {
    const institutions = await prisma.hospital.findMany({
      where: { verification: 'VERIFIED' },
      select: { id: true, name: true, type: true, city: true, state: true, address: true, phone: true, latitude: true, longitude: true },
      orderBy: { name: 'asc' }
    });
    res.json(institutions);
  } catch {
    res.status(503).json({ error: 'Directory is currently unavailable.' });
  }
});
const server = app.listen(process.env.PORT || 4000, () => console.log('LifeLink API listening'));
const expiryTimer = setInterval(() => expireBloodRequests(prisma).catch(() => {
  console.warn('Blood request expiry sweep unavailable.');
}), 60_000);
expiryTimer.unref();
let routing = false;
async function retryRouting() {
  if (routing) return;
  routing = true;
  try { await Promise.all([retryUnroutedBloodRequests(prisma), retryUnroutedEnquiries(prisma)]); }
  catch { console.warn('Pending blood request routing unavailable.'); }
  finally { routing = false; }
}
const routingTimer = setInterval(retryRouting, 60_000);
routingTimer.unref();
let escalating = false;
async function runEscalation() {
  if (escalating) return;
  escalating = true;
  try { await escalateUnacknowledged(prisma); }
  catch { console.warn('Donation escalation temporarily unavailable.'); }
  finally { escalating = false; }
}
const escalationTimer = setInterval(runEscalation, 30_000);
escalationTimer.unref();
runEscalation();
retryRouting();
expireBloodRequests(prisma).catch(() => console.warn('Initial blood request expiry sweep unavailable.'));
async function shutdown() {
  clearInterval(expiryTimer);
  clearInterval(routingTimer);
  clearInterval(escalationTimer);
  server.close();
  await prisma.$disconnect();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
