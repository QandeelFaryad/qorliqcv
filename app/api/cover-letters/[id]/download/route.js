import { COVER_LETTER_TEMPLATES } from "@/components/cover-letter/CoverLetterDocument";
import { authorizeDownload, deliveryAction, prepareDelivery, ownedLetter, paymentError, paymentResponse } from "@/lib/letterPayments";
import { exportLetter, verifiedSnapshot } from "./exportLetter";
import { printLetter } from "./printLetter";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const letter = await ownedLetter(request, id);
    const body = await request.json().catch(() => null);
    if (typeof body?.deliveryId !== "string" || !/^[a-f0-9-]{36}$/i.test(body.deliveryId))
      throw paymentError(400, "Invalid transfer.");
    if (body.action) {
      const result = await deliveryAction(letter, body);
      return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
    }
    const format = body.format;
    if (!["pdf", "docx", "txt"].includes(format))
      throw paymentError(400, "Invalid download format.");
    if (body.revision !== letter.revision)
      throw paymentError(409, "The letter changed. Refresh the preview and try again.");
    await authorizeDownload(letter, body.order);
    const pending = letter.letterOrder.delivery;
    if (pending?.issued || pending?.expires > new Date())
      throw paymentError(409, "This download is already in progress.");
    const template = COVER_LETTER_TEMPLATES.find(item => item.id === letter.templateId);
    if (!template) throw paymentError(409, "Template unavailable.");
    let file;
    try {
      if (format === "pdf") {
        const snapshot = body.snapshot;
        if (!Array.isArray(snapshot?.tree) || !Array.isArray(snapshot.styles) ||
            JSON.stringify(snapshot).length > 1500000) throw Error("Invalid layout");
        file = await printLetter(verifiedSnapshot(snapshot, letter, template));
      } else {
        file = await exportLetter(letter, template, format);
      }
    } catch {
      throw paymentError(500, "Could not prepare the file. Your download was not used.");
    }
    if (!file.length || file.length >= 1000000)
      throw paymentError(413, "Could not fit the complete letter under 1 MB. Please try another format.");

    const bytes = await prepareDelivery(letter, format, body.deliveryId, file);
    return new Response(bytes, { headers: {
      "Content-Type": "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    return paymentResponse(error);
  }
}
