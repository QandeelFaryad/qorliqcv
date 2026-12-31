export function normalizeDate(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toISOString();
}

export function cvPaymentAccess(user) {
  const plan = String(user.plan || "free");
  const subscriptionStatus = String(
    user.subscriptionStatus || "inactive"
  ).toLowerCase();

  const oneTimeAccessStatus = String(
    user.oneTimeAccessStatus || ""
  ).toLowerCase();

  const accessExpiresAt = normalizeDate(user.accessExpiresAt);
  const subscriptionEndDate = normalizeDate(
    user.subscriptionEndDate
  );

  const isOneTime = plan.toLowerCase() === "one-time";

  const expiresAt = isOneTime
    ? accessExpiresAt
    : subscriptionEndDate || accessExpiresAt;

  const hasFutureExpiry =
    Boolean(expiresAt) &&
    new Date(expiresAt).getTime() > Date.now();

  const isExpired =
    Boolean(expiresAt) &&
    new Date(expiresAt).getTime() <= Date.now();

  const activeStatuses = ["active", "trialing", "paid"];

  const blockedOneTimeStatuses = [
    "expired",
    "revoked",
    "refunded",
    "failed",
    "canceled",
    "cancelled",
  ];

  const hasAccess = isOneTime
    ? hasFutureExpiry &&
      !blockedOneTimeStatuses.includes(oneTimeAccessStatus)
    : activeStatuses.includes(subscriptionStatus) && !isExpired;

  return {
    plan, subscriptionStatus, oneTimeAccessStatus, accessExpiresAt, subscriptionEndDate,
    isOneTime, expiresAt, isExpired, hasAccess,
  };
}
