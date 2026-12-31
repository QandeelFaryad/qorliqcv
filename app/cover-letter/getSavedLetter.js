import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/authOptions";
import { connectDB } from "@/lib/mongodb";
import CoverLetter from "@/models/CoverLetter";

export async function getSavedLetter(id) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId || typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) notFound();

  await connectDB();
  const letter = await CoverLetter.findOne({ _id: id, userId })
    .select("-_id draftKey revision templateId fontFamily lineSpacing firstName lastName jobTitle address phone email companyName hiringManager date body bodyHtml")
    .lean();
  if (!letter) notFound();

  return letter;
}
