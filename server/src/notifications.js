// In-app notifications are persisted for the recipient. External adapters can
// be replaced when a delivery provider is available.
export async function createInAppNotifications(tx, userIds, title, message) {
  const recipients = [...new Set(userIds)];
  if (!recipients.length) return;
  await tx.notification.createMany({
    data: recipients.map(userId => ({ userId, title, message }))
  });
}
export const externalDelivery = {
  async email() { return { status: 'NOT_CONFIGURED' }; },
  async sms() { return { status: 'NOT_CONFIGURED' }; },
  async push() { return { status: 'NOT_CONFIGURED' }; }
};
