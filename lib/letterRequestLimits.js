import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";

export function rejectLetterRequest(status, error, retryAfter) {
  const headers = { "Cache-Control": "private, no-store" };
  if (retryAfter) headers["Retry-After"] = String(retryAfter);
  return Response.json({ error }, { status, headers });
}

const limited = seconds => rejectLetterRequest(429, "Too many requests. Please try again shortly.", seconds);
let indexReady;

// Each accepted request reserves one interval. Allow a bounded burst after idle time.
// MongoDB's unique _id makes the conditional reservation atomic across instances.
export async function throttle(key, interval, burst) {
  await connectDB();
  const limits = mongoose.connection.collection("coverletterrequestlimits");
  indexReady ??= limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    .catch(error => { indexReady = undefined; throw error; });
  await indexReady;
  const now = Date.now();
  const next = { $add: [{ $max: ["$next", now] }, interval] };
  try {
    await limits.updateOne(
      { _id: key, next: { $lte: now + (burst - 1) * interval } },
      [{ $set: { next, expiresAt: { $toDate: next } } }],
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    return limited(Math.ceil(interval / 1000));
  }
}

// Shed bursts before opening sessions or hitting the shared limiter.
const bursts = new Map();
function clientKey(request) {
  const address = process.env.VERCEL === "1"
    ? request.headers.get("x-vercel-forwarded-for")?.trim()
    : "127.0.0.1";
  if (!address || !isIP(address)) return null;
  return createHmac("sha256", process.env.NEXTAUTH_SECRET).update(address).digest("hex");
}

// Separate shared-network capacity for operations that queue work or call AI.
export function limitLetterWork(request, action) {
  const ip = clientKey(request);
  if (!ip) return rejectLetterRequest(403, "Invalid request source.");
  return action === "save"
    ? throttle("draft-ip:" + ip, 15000, 20)
    : throttle("ai-ip:" + ip, 30000, 12);
}

export async function limitLetterTraffic(request, scope) {
  const ip = clientKey(request);
  if (!ip) return rejectLetterRequest(403, "Invalid request source.");
  const key = scope + ":" + ip;
  const now = Date.now();
  let entry = bursts.get(key);
  if (!entry || entry.until <= now) {
    if (bursts.size >= 4096) bursts.delete(bursts.keys().next().value);
    entry = { count: 0, until: now + 1000 };
    bursts.set(key, entry);
  }
  if (++entry.count > 20) return limited(1);
  return throttle(key, 500, 40);
}
