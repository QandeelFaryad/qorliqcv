import { getSavedLetter } from "../../getSavedLetter";
import LetterPreview from "./LetterPreview";
import "../../create/cover-letter-create.css";
import "./preview.css";

export default async function CoverLetterPreviewPage({ params }) {
  const { id } = await params;
  const letter = await getSavedLetter(id);
  return <LetterPreview key={id + ":" + letter.revision} id={id} letter={letter} />;
}
