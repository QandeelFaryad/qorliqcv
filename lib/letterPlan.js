// Cover Letter purchases have their own price, independent of CV plans.
const amountPence = 199;

export function letterAccessDeadline(paidAt) {
  return new Date(new Date(paidAt).getTime() + 72 * 60 * 60 * 1000);
}

export const letterPlan = {
  id: "one-time",
  serviceId: "cover-letter",
  name: "One-Time Payment",
  type: "payment",
  amountPence,
  price: "\u00a3" + (amountPence / 100).toFixed(2),
  smallText: "One cover letter download, no subscription",
  features: ["Choose PDF, MS Word or TXT", "One download in your chosen format", "No auto-renewal"],
};

export function letterCheckout(id, order) {
  return "/checkout?" + new URLSearchParams({ plan: letterPlan.id, letterId: id, order });
}
