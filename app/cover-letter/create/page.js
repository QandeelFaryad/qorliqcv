import { getSavedLetter } from "../getSavedLetter";
import CreateLetter from "./CreateLetter";

export default async function CoverLetterCreatePage({ searchParams }) {
  const { edit } = await searchParams;
  const letter = edit === undefined ? null : await getSavedLetter(edit);
  return <CreateLetter key={edit || "new"} initialLetter={letter} />;
}
