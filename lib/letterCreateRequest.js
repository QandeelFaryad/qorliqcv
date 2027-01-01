import { randomUUID } from "node:crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import User from "@/models/User";
import CoverLetter from "@/models/CoverLetter";
import { limitLetterTraffic, limitLetterWork, rejectLetterRequest, throttle } from "./letterRequestLimits";

export const maxCvBytes = 4 * 1024 * 1024;
const sizes = { save: 256 * 1024, generate: 64 * 1024, import: maxCvBytes + 65536 };

export function validFields(value, keys) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every(key => keys.includes(key));
}

export function validText(value, limit) {
  return typeof value === "string" && value.length <= limit &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value);
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  if (!origin) return site === "same-origin";
  const host = request.headers.get("host") || new URL(request.url).host;
  const protocol = process.env.VERCEL === "1" ? "https:" : new URL(request.url).protocol;
  return origin === protocol + "//" + host;
}

async function readInput(request, limit, multipart) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const buffer = Buffer.allocUnsafe(limit);
  let size = 0;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    reader.cancel().catch(() => {});
  }, 20000);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (timedOut) return rejectLetterRequest(408, "Request timed out.");
      if (done) break;
      if (size + value.byteLength > limit) {
        reader.cancel().catch(() => {});
        return rejectLetterRequest(413, "Request is too large.");
      }
      buffer.set(value, size);
      size += value.byteLength;
    }
  } finally {
    clearTimeout(timer);
    reader.releaseLock();
  }
  const bytes = buffer.subarray(0, size);
  if (!multipart) return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  return new Response(bytes, { headers: { "Content-Type": request.headers.get("content-type") } }).formData();
}

export async function readLetterRequest(request, action) {
  if (!sameOrigin(request)) return rejectLetterRequest(403, "Forbidden.");
  const multipart = action === "import";
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== (multipart ? "multipart/form-data" : "application/json") ||
      (request.headers.get("content-encoding") || "identity") !== "identity")
    return rejectLetterRequest(415, "Unsupported request format.");
  const length = request.headers.get("content-length");
  if (length !== null && !/^\d+$/.test(length)) return rejectLetterRequest(400, "Invalid size.");
  if (Number(length) > sizes[action]) return rejectLetterRequest(413, "Request is too large.");

  const traffic = await limitLetterTraffic(request, "create-api");
  if (traffic) return traffic;
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (typeof userId !== "string" || !/^[a-f0-9]{24}$/i.test(userId) || !await User.exists({ _id: userId }))
    return rejectLetterRequest(401, "Please log in to continue.");
  const limited = action === "save"
    ? await throttle("save:" + userId, 1000, 20)
    : await throttle("ai:" + userId, 5000, 2);
  if (limited) return limited;
  if (action !== "save") {
    const busy = await limitLetterWork(request, action);
    if (busy) return busy;
  }

  try {
    const input = await readInput(request, sizes[action], multipart);
    return input instanceof Response ? input : { input, userId };
  } catch {
    return rejectLetterRequest(400, "Invalid request body.");
  }
}

// Keep the existing shared ten-per-hour quota and allow one active AI call.
// The lease expires if a serverless instance terminates before cleanup.
export async function withLetterAI(userId, run) {
  const limits = CoverLetter.db.collection("coverletterairates");
  const now = Date.now();
  const hour = Math.floor(now / 3600000);
  const lease = randomUUID();
  try {
    await limits.updateOne({
      _id: userId,
      $and: [
        { $or: [{ hour: { $ne: hour } }, { count: { $lt: 10 } }] },
        { $or: [{ busyUntil: { $exists: false } }, { busyUntil: { $lte: now } }] },
      ],
    }, [{ $set: {
      hour, lease, busyUntil: now + 60000,
      count: { $cond: [{ $eq: ["$hour", hour] }, { $add: ["$count", 1] }, 1] },
    } }], { upsert: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const state = await limits.findOne({ _id: userId });
    if (state?.hour === hour && state.count >= 10)
      return rejectLetterRequest(429, "Hourly AI limit reached. Try again next hour.",
        Math.ceil(((hour + 1) * 3600000 - now) / 1000));
    return rejectLetterRequest(429, "An AI request is already in progress.", 5);
  }
  try {
    return await run();
  } finally {
    await limits.updateOne({ _id: userId, lease }, { $unset: { lease: 1, busyUntil: 1 } });
  }
}
