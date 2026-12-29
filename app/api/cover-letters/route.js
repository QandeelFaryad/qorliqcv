import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import CoverLetter from "@/models/CoverLetter";

export const runtime = "nodejs";
const fail = (error, status) => Response.json({error}, {status});
let indexes;

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) return fail("Please log in to save.", 401);
    if (req.headers.get("sec-fetch-site") === "cross-site") return fail("Forbidden.", 403);
    if (!req.headers.get("content-type")?.startsWith("application/json")) return fail("Expected JSON.", 415);
    const payload = await req.json().catch(() => null);
    const { action, draftKey, fields, revision } = payload || {};
    if (action !== "save" || !fields || typeof draftKey !== "string" ||
        !/^[a-f0-9-]{36}$/i.test(draftKey) || !Number.isSafeInteger(revision) || revision < 0)
      return fail("Invalid save request.", 400);

    const data = {};
    for (const key of ["templateId","firstName","lastName","jobTitle","address","phone",
      "email","companyName","hiringManager","date","body","bodyHtml"]) {
      const value = fields[key] ?? "";
      const limit = key === "bodyHtml" ? 60000 : key === "body" ? 15000 : 400;
      if (typeof value !== "string" || value.length > limit) return fail("Invalid field: " + key, 400);
      data[key] = value;
    }
    // Store editor markup as untrusted data only. Never inject it into a page without sanitizing.
    if (!data.templateId.trim()) return fail("Choose a template.", 400);
    await connectDB();
    indexes ??= CoverLetter.createIndexes().catch(error => { indexes = null; throw error; });
    await indexes;
    const doc = revision === 0
      ? await CoverLetter.create({ ...data, userId, draftKey, revision: 1 })
      : await CoverLetter.findOneAndUpdate(
          { userId, draftKey, revision, isdownload: false },
          { $set: data, $inc: { revision: 1 } },
          { new: true, runValidators: true }
        );
    if (!doc) return fail("This letter is unavailable or has changed.", 409);
    return Response.json({ id: doc._id, revision: doc.revision, saved: true });
  } catch (error) {
    if (error.code === 11000) return fail("This draft already exists.", 409);
    return fail("Unable to save the letter. Please retry.", 500);
  }
}
