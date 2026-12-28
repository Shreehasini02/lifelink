import { Router } from 'express';
import { coordinates, distanceKm } from './blood-utils.js';
import { routeBloodRequest } from './blood-routing.js';

export const bloodGroups = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'];
export const components = ['WHOLE_BLOOD','RED_CELLS','PLATELETS','PLASMA'];
const priorities = ['URGENT','CRITICAL'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = value => typeof value === 'string' ? value.trim() : '';
const validEmail = value => value.length <= 254 && emailPattern.test(value);
const validCity = value => value.length >= 2 && value.length <= 100;

async function findInventory(db, { bloodGroup, component, city, latitude = null, longitude = null, radius = 50 }) {
  const rows = await db.bloodInventory.findMany({
    where: { ...(bloodGroup && { bloodGroup }), ...(component && { component }),
      hospital: { verification: 'VERIFIED', ...(city && { city: { equals: city.trim(), mode: 'insensitive' } }) } },
    select: { id: true, bloodGroup: true, component: true, units: true, updatedAt: true,
      hospital: { select: { id: true, name: true, city: true, phone: true, latitude: true, longitude: true } } }
  });
  return rows.map(row => {
    const h = row.hospital;
    const distance = latitude !== null && coordinates(h.latitude, h.longitude)
      ? distanceKm(latitude, longitude, h.latitude, h.longitude) : null;
    return { ...row, distanceKm: distance };
  }).filter(row => latitude === null || (row.distanceKm !== null && row.distanceKm <= radius))
    .sort((a,b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0) || a.hospital.name.localeCompare(b.hospital.name));
}

export function bloodRoutes(db) {
  const router = Router();
  router.post('/donors', async (req, res) => {
    const name = clean(req.body?.name), email = clean(req.body?.email).toLowerCase();
    const city = clean(req.body?.city), bloodGroup = req.body?.bloodGroup;
    if (name.length < 2 || name.length > 100 || !validEmail(email) || !validCity(city) ||
        !bloodGroups.includes(bloodGroup) || req.body?.acknowledged !== true) {
      return res.status(400).json({ error: 'Check your details and acknowledge the donor notice.' });
    }
    try {
      const donor = await db.bloodDonorRegistration.create({
        data: { name, email, city, bloodGroup, available: req.body.available === true },
        select: { id: true }
      });
      res.status(201).json({ reference: donor.id });
    } catch (error) {
      if (error.code === 'P2002') return res.status(409).json({ error: 'This email already has a donor registration.' });
      res.status(503).json({ error: 'Registration is temporarily unavailable.' });
    }
  });

  router.post('/requests', async (req, res) => {
    const city = clean(req.body?.city), contactEmail = clean(req.body?.contactEmail).toLowerCase();
    const { bloodGroup, component, priority, units, latitude, longitude, radius = 50 } = req.body ?? {};
    const hasLocation = latitude != null || longitude != null;
    if (!validCity(city) || !validEmail(contactEmail) || !bloodGroups.includes(bloodGroup) ||
        !components.includes(component) || !priorities.includes(priority) ||
        !Number.isInteger(units) || units < 1 || units > 100 ||
        (hasLocation && !coordinates(latitude, longitude)) || !Number.isFinite(radius) ||
        radius < 1 || radius > 500 || req.body?.acknowledged !== true) {
      return res.status(400).json({ error: 'Check the request details and acknowledge the coordination notice.' });
    }
    try {
      const now = new Date();
      const possibleDuplicate = await db.bloodRequest.findFirst({
        where: { bloodGroup, component, city: { equals: city, mode: 'insensitive' },
          status: { in: ['SUBMITTED','ROUTED','ACKNOWLEDGED','IN_PROGRESS'] },
          createdAt: { gte: new Date(now.getTime() - 2 * 60 * 60 * 1000) } },
        select: { id: true }, orderBy: { createdAt: 'desc' }
      });
      const request = await db.bloodRequest.create({
        data: { city, contactEmail, bloodGroup, component, priority, units, radiusKm: radius,
          latitude: hasLocation ? latitude : null, longitude: hasLocation ? longitude : null,
          duplicateOfId: possibleDuplicate?.id, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) },
        select: { id: true, status: true, expiresAt: true, city: true, bloodGroup: true, component: true,
          priority: true, latitude: true, longitude: true }
      });
      try {
        const routed = await routeBloodRequest(db, request, radius);
        if (routed) request.status = 'ROUTED';
      } catch {
        console.warn('Blood request routing is temporarily unavailable.');
      }
      let matches = null;
      try {
        const rows = await findInventory(db, { bloodGroup, component, city: hasLocation ? null : city,
          latitude: hasLocation ? latitude : null, longitude: hasLocation ? longitude : null, radius });
        matches = rows.filter(row => row.units > 0).map(row => ({ ...row, sufficientUnits: row.units >= units }));
      } catch {
        console.warn('Inventory matching unavailable after request submission.');
      }
      res.status(201).json({ reference: request.id, status: request.status, expiresAt: request.expiresAt, matches });
    } catch {
      res.status(503).json({ error: 'Request submission is temporarily unavailable.' });
    }
  });

  router.get('/inventory', async (req, res) => {
    const { bloodGroup, component, city } = req.query;
    const latitude = req.query.latitude === undefined ? null : Number(req.query.latitude);
    const longitude = req.query.longitude === undefined ? null : Number(req.query.longitude);
    const radius = req.query.radius === undefined ? 50 : Number(req.query.radius);
    if ((bloodGroup && !bloodGroups.includes(bloodGroup)) || (component && !components.includes(component)) ||
        (city && (typeof city !== 'string' || !validCity(city))) ||
        ((latitude !== null || longitude !== null) && !coordinates(latitude, longitude)) ||
        !Number.isFinite(radius) || radius < 1 || radius > 500) {
      return res.status(400).json({ error: 'Invalid inventory filters.' });
    }
    try {
      res.json(await findInventory(db, { bloodGroup, component, city, latitude, longitude, radius }));
    } catch {
      res.status(503).json({ error: 'Inventory is temporarily unavailable.' });
    }
  });
  router.post('/matches', async (req, res) => {
    const { bloodGroup, component, units, latitude = null, longitude = null } = req.body ?? {};
    const city = clean(req.body?.city);
    const radius = req.body?.radius ?? 50;
    const hasLocation = latitude !== null || longitude !== null;
    if (!bloodGroups.includes(bloodGroup) || !components.includes(component) ||
        !Number.isInteger(units) || units < 1 || units > 100 ||
        (hasLocation ? !coordinates(latitude, longitude) : !validCity(city)) ||
        !Number.isFinite(radius) || radius < 1 || radius > 500) {
      return res.status(400).json({ error: 'Invalid matching details.' });
    }
    try {
      const rows = await findInventory(db, { bloodGroup, component, city: hasLocation ? null : city, latitude, longitude, radius });
      res.json(rows.filter(row => row.units > 0).map(row => ({ ...row, sufficientUnits: row.units >= units })));
    } catch {
      res.status(503).json({ error: 'Matching is temporarily unavailable.' });
    }
  });
  return router;
}
