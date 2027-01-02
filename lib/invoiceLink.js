import { createHmac, timingSafeEqual } from "node:crypto";

function signature(id, expires) {
  return createHmac("sha256", process.env.NEXTAUTH_SECRET)
    .update(`invoice-pdf/v1/${id}/${expires}`)
    .digest("base64url");
}

export function invoiceLink(base, id) {
  const url = new URL("/api/user/invoices", base);
  const expires = String(Math.floor(Date.now() / 1000) + 30 * 86400);
  url.searchParams.set("id", id);
  url.searchParams.set("expires", expires);
  url.searchParams.set("signature", signature(id, expires));
  return url.href;
}

export function validInvoiceLink(params) {
  const id = params.get("id");
  const expires = params.get("expires");
  const token = params.get("signature");
  if (!process.env.NEXTAUTH_SECRET || !/^(in|pi)_[A-Za-z0-9_]{1,125}$/.test(id) ||
      !/^\d{10}$/.test(expires) || Number(expires) * 1000 <= Date.now() ||
      !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(signature(id, expires)));
}
