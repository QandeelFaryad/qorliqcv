import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import CoverLetter from "@/models/CoverLetter";
import { getSavedLetter } from "@/app/cover-letter/getSavedLetter";

export async function GET(_request, { params }) {
  const { id } = await params;
  const letter = await getSavedLetter(id);
  delete letter.draftKey;
  return Response.json(letter, { headers: { "Cache-Control": "private, no-store" } });
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) return Response.json({ message: "Please log in to delete a Cover Letter." }, { status: 401 });
    if (request.headers.get("sec-fetch-site") === "cross-site")
      return Response.json({ message: "Forbidden." }, { status: 403 });

    const { id } = await params;
    if (typeof id !== "string" || !/^[0-9a-f]{24}$/i.test(id))
      return Response.json({ message: "Invalid Cover Letter ID." }, { status: 400 });

    await connectDB();
    const result = await CoverLetter.deleteOne({ _id: id, userId });
    if (!result.deletedCount)
      return Response.json({ message: "Cover Letter not found." }, { status: 404 });
    return Response.json({ success: true });
  } catch {
    return Response.json({ message: "Unable to delete Cover Letter." }, { status: 500 });
  }
}
