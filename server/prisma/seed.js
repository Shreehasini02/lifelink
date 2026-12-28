import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
// Fictional demonstration records. These institutions are not real verified providers.
const groups = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'];
try {
  const users = [
    ['donor@lifelink.example', 'Ananya Rao', 'DONOR_FAMILY'],
    ['coordinator@lifelink.example', 'Dr. Meera Shah', 'HOSPITAL_COORDINATOR'],
    ['admin@lifelink.example', 'LifeLink Demo Admin', 'ADMIN']
  ];
  for (const [email, name, role] of users) {
    await db.user.upsert({ where: { email }, update: {}, create: { email, name, role } });
  }
  const donorUser = await db.user.findUniqueOrThrow({ where: { email: users[0][0] } });
  await db.donor.upsert({ where: { userId: donorUser.id }, update: {}, create: { userId: donorUser.id, city: 'Bengaluru', bloodGroup: 'O_POS', available: true } });
  const institutions = [
    ['Demo Bengaluru Health Centre', 'TRANSPLANT_CENTRE', 'Bengaluru', 'Karnataka', 12.9716, 77.5946],
    ['Demo City Blood Bank', 'BLOOD_BANK', 'Bengaluru', 'Karnataka', 12.9352, 77.6245],
    ['Demo Pune Medical Centre', 'HOSPITAL', 'Pune', 'Maharashtra', 18.5204, 73.8567],
    ['Demo South Bengaluru Transplant Centre', 'TRANSPLANT_CENTRE', 'Bengaluru', 'Karnataka', 12.91, 77.60]
  ];
  for (const [i, [name, type, city, state, latitude, longitude]] of institutions.entries()) {
    const registrationNo = 'DEMO-LL-' + (i + 1);
    const hospital = await db.hospital.upsert({
      where: { registrationNo }, update: {},
      create: { registrationNo, name, type, city, state, latitude, longitude, verification: 'VERIFIED', address: 'Demo address, ' + city, phone: 'Demo contact' }
    });
    for (const [j, bloodGroup] of groups.entries()) {
      await db.bloodInventory.upsert({
        where: { hospitalId_bloodGroup_component: { hospitalId: hospital.id, bloodGroup, component: 'WHOLE_BLOOD' } },
        update: {}, create: { hospitalId: hospital.id, bloodGroup, units: 4 + ((i + j * 3) % 12) }
      });
    }
    for (const component of ['PLATELETS', 'PLASMA']) {
      await db.bloodInventory.upsert({
        where: { hospitalId_bloodGroup_component: { hospitalId: hospital.id, bloodGroup: 'O_POS', component } },
        update: {}, create: { hospitalId: hospital.id, bloodGroup: 'O_POS', component, units: 6 + i }
      });
    }
    if (i === 0 || i === 1 || i === 3) {
      const coordinator = await db.user.findUniqueOrThrow({ where: { email: users[1][0] } });
      await db.hospitalStaff.upsert({ where: { userId_hospitalId: { userId: coordinator.id, hospitalId: hospital.id } }, update: {}, create: { userId: coordinator.id, hospitalId: hospital.id } });
    }
  }
  const demoHospital = await db.hospital.findUniqueOrThrow({ where: { registrationNo: 'DEMO-LL-1' } });
  await db.bloodRequest.upsert({
    where: { id: '00000000-0000-4000-8000-000000000001' }, update: {},
    create: { id: '00000000-0000-4000-8000-000000000001', requesterId: donorUser.id,
      hospitalId: demoHospital.id, bloodGroup: 'O_POS', units: 2, priority: 'URGENT',
      city: 'Bengaluru', status: 'FULFILLED' }
  });
  await db.donationEnquiry.upsert({
    where: { id: '00000000-0000-4000-8000-000000000002' }, update: {},
    create: { id: '00000000-0000-4000-8000-000000000002', submitterId: donorUser.id,
      hospitalId: demoHospital.id, type: 'TISSUE', tissue: 'CORNEA', city: 'Bengaluru', status: 'ACKNOWLEDGED' }
  });
  console.log('LifeLink demo data seeded.');
} finally {
  await db.$disconnect();
}
