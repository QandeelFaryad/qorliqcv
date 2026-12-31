import { checkPurchase, ownedLetter, paymentResponse } from "@/lib/letterPayments";

export async function POST(req, { params }) {
  try {
    const { id } = await params;
    const letter = await ownedLetter(req, id);
    const body = await req.json().catch(() => null);
    const result = await checkPurchase(letter, body || {});
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return paymentResponse(error);
  }
}
