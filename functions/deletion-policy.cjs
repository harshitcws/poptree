function loadPolicy(env = process.env) {
  const positive = (key) => {
    const value = Number(env[key]);
    if (!Number.isInteger(value) || value < 1 || value > 36500) throw new Error(`Configure ${key} with an approved number of days.`);
    return value;
  };
  if (env.ACCOUNT_DELETION_ENABLED !== "true") throw new Error("Account deletion is not enabled.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.POPTREE_SUPPORT_EMAIL || "")) throw new Error("Configure the verified support email.");
  if (!/^[A-Za-z0-9._-]{1,60}$/.test(env.DELETION_POLICY_VERSION || "")) throw new Error("Configure the approved policy version.");
  return {
    version: env.DELETION_POLICY_VERSION, supportEmail: env.POPTREE_SUPPORT_EMAIL,
    processingDays: positive("DELETION_PROCESSING_DAYS"),
    businessRetentionDays: positive("DELETION_BUSINESS_RETENTION_DAYS"),
    receiptRetentionDays: positive("DELETION_RECEIPT_RETENTION_DAYS"),
    backupRetentionDays: positive("DELETION_BACKUP_RETENTION_DAYS"),
  };
}
module.exports = { loadPolicy };
