import { limitLetterTraffic, rejectLetterRequest } from "@/lib/letterRequestLimits";

export const config = { matcher: "/cover-letter/create" };

export async function proxy(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  if (request.nextUrl.search.length > 2048) return rejectLetterRequest(414, "URL too long.");
  try {
    return await limitLetterTraffic(request, "create-page");
  } catch {
    return rejectLetterRequest(503, "Please try again shortly.", 5);
  }
}
