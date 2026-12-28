const groups = ['A_POS','A_NEG','B_POS','B_NEG','AB_POS','AB_NEG','O_POS','O_NEG'];
const components = ['WHOLE_BLOOD','RED_CELLS','PLATELETS','PLASMA'];

// Internal operation for the future hospital workspace integration.
export async function updateInventory(db, { hospitalId, actorId, entries }) {
  if (!Array.isArray(entries) || !entries.length || entries.length > 32 ||
      entries.some(e => !groups.includes(e.bloodGroup) || !components.includes(e.component) ||
        !Number.isInteger(e.units) || e.units < 0 || e.units > 100000)) {
    throw new Error('Invalid inventory entries.');
  }
  const keys = entries.map(e => e.bloodGroup + ':' + e.component);
  if (new Set(keys).size !== keys.length) throw new Error('Duplicate inventory entries.');
  return db.$transaction(async tx => {
    const rows = [];
    for (const { bloodGroup, component, units } of entries) {
      rows.push(await tx.bloodInventory.upsert({
        where: { hospitalId_bloodGroup_component: { hospitalId, bloodGroup, component } },
        create: { hospitalId, bloodGroup, component, units }, update: { units }
      }));
    }
    await tx.auditLog.create({ data: { actorId, action: 'INVENTORY_UPDATED', entity: 'HOSPITAL', entityId: hospitalId } });
    return rows;
  });
}
