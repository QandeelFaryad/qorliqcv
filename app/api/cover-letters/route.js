import { parseFragment, serialize } from "parse5";
import { readLetterRequest, validFields, validText } from "@/lib/letterCreateRequest";
import { limitLetterWork, throttle } from "@/lib/letterRequestLimits";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import { COVER_LETTER_TEMPLATES } from "@/components/cover-letter/CoverLetterDocument";
import { scheduleCoverLetter } from "@/lib/scheduleCoverLetter";
import { letterFonts, lineSpacing } from "@/lib/letterFormatting";
import CoverLetter, { ensureLetterIndexes } from "@/models/CoverLetter";

export const runtime = "nodejs";
const fail = (error, status) => Response.json({error}, {status});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) return fail("Please log in to view your Cover Letters.", 401);
    await connectDB();
    const saved = await CoverLetter.find({ userId })
      .select({
        templateId: 1, jobTitle: 1, companyName: 1, firstName: 1, lastName: 1,
        createdAt: 1, updatedAt: 1,
        hasBody: { $ne: [{ $ifNull: ["$body", ""] }, ""] },
      })
      .sort({ updatedAt: -1, _id: -1 })
      .lean();

    const letters = saved.map(letter => {
      const position = [letter.jobTitle, letter.companyName].filter(Boolean).join(" - ");
      const author = [letter.firstName, letter.lastName].filter(Boolean).join(" ");
      const template = COVER_LETTER_TEMPLATES.find(item => item.id === letter.templateId);
      return {
        id: String(letter._id),
        title: position || author || "Untitled Cover Letter",
        templateName: template?.name || letter.templateId,
        status: letter.hasBody ? "completed" : "draft",
        createdAt: letter.createdAt,
        updatedAt: letter.updatedAt,
      };
    });
    return Response.json({ success: true, letters }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return fail("Unable to load your Cover Letters.", 500);
  }
}

const textFields = ["templateId", "firstName", "lastName", "jobTitle", "address", "phone",
  "email", "companyName", "hiringManager", "date", "body", "bodyHtml"];
const tags = new Set(["br", "b", "i", "strong", "em", "u", "strike", "s", "ul", "ol", "li", "p", "div", "span"]);

// Match formattedNodes while bounding the work of subsequent renderers.
function cleanEditorHtml(html) {
  if (!html) return "";
  if (html.split("<", 4001).length > 4000) return null;
  const root = parseFragment(html);
  function clean(parent, depth) {
    if (depth > 48) return false;
    for (const node of parent.childNodes) {
      if (!node.tagName) continue;
      if (["script", "style", "iframe", "object", "embed", "template", "svg", "math"].includes(node.tagName)) return false;
      const href = node.attrs.find(attr => attr.name === "href")?.value;
      node.attrs = [];
      if (node.tagName === "a" && /^https?:\/\//i.test(href)) {
        node.attrs.push({ name: "href", value: href });
      } else if (!tags.has(node.tagName)) {
        node.nodeName = node.tagName = "span";
      }
      if (!clean(node, depth + 1)) return false;
    }
    return true;
  }
  if (!clean(root, 0)) return null;
  const result = serialize(root);
  return result.length <= 60000 ? result : null;
}

export async function POST(req) {
  try {
    const checked = await readLetterRequest(req, "save");
    if (checked instanceof Response) return checked;
    const { userId, input } = checked;
    if (!validFields(input, ["action", "draftKey", "fields", "revision"]) ||
        !validFields(input.fields, [...textFields, "lineSpacing", "fontFamily"]))
      return fail("Invalid save request.", 400);
    const { action, draftKey, fields, revision } = input;
    if (action !== "save" || !fields || typeof draftKey !== "string" ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(draftKey) || !Number.isSafeInteger(revision) || revision < 0)
      return fail("Invalid save request.", 400);

    const data = {};
    for (const key of textFields) {
      const value = fields[key] === undefined ? "" : fields[key];
      const limit = key === "bodyHtml" ? 60000 : key === "body" ? 15000 : 400;
      if (!validText(value, limit)) return fail("Invalid field: " + key, 400);
      data[key] = value;
    }
    if (fields.fontFamily !== undefined) {
      if (typeof fields.fontFamily !== "string" ||
          (fields.fontFamily !== "" && !Object.hasOwn(letterFonts, fields.fontFamily)))
        return fail("Invalid font.", 400);
      data.fontFamily = fields.fontFamily;
    }
    if (fields.lineSpacing !== undefined) {
      const value = fields.lineSpacing;
      if (!Number.isFinite(value) || value < lineSpacing.min || value > lineSpacing.max)
        return fail("Invalid line spacing.", 400);
      data.lineSpacing = value;
    }
    if (!COVER_LETTER_TEMPLATES.some(template => template.id === data.templateId))
      return fail("Choose a valid template.", 400);
    if (revision === 0) {
      const limited = await throttle("draft:" + userId, 120000, 5);
      if (limited) return limited;
      const busy = await limitLetterWork(req, "save");
      if (busy) return busy;
    }
    data.bodyHtml = cleanEditorHtml(data.bodyHtml);
    if (data.bodyHtml === null) return fail("Invalid or overly complex letter formatting.", 400);
    await ensureLetterIndexes();
    const doc = revision === 0
      ? await CoverLetter.create({ ...data, userId, draftKey, revision: 1 }).catch(async error => {
          // A lost response may leave a completed save on the server.
          if (error.code !== 11000) throw error;
          const saved = await CoverLetter.findOne({ userId, draftKey, revision: 1, ...data })
            .select("_id revision createdAt notificationScheduledAt").lean();
          if (!saved) throw error;
          return saved;
        })
      : await CoverLetter.findOneAndUpdate(
          { userId, draftKey, revision },
          { $set: data, $inc: { revision: 1 } },
          { new: true, runValidators: true }
        );
    if (!doc) return fail("This letter is unavailable or has changed.", 409);
    if (revision === 0 && !doc.notificationScheduledAt) {
      try {
        await scheduleCoverLetter(doc);
      } catch (error) {
        // The recovery job can pick up the saved record if the queue is offline.
        console.error("Cover Letter scheduling failed", String(doc._id), error.name);
      }
    }
    return Response.json({ id: doc._id, revision: doc.revision, saved: true });
  } catch (error) {
    if (error.code === 11000) return fail("This draft already exists.", 409);
    return fail("Unable to save the letter. Please retry.", 500);
  }
}
