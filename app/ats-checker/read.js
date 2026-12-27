import { unzipSync, strFromU8 } from "fflate";
function word(bytes) {
  const path = "word/document.xml";
  let count = 0;
  const files = unzipSync(bytes, {
    filter(entry) {
      if (++count > 2000) throw Error();
      if (entry.name !== path) return false;
      if (!entry.originalSize || entry.originalSize > 5e6) throw Error();
      return true;
    },
  });
  const xml = strFromU8(files[path]);
  if (/<!DOCTYPE/i.test(xml)) throw Error();
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw Error();
  return Array.from(doc.getElementsByTagNameNS("*", "p"), (p) =>
    Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
      "",
    ),
  ).join("\n");
}
async function pdf(bytes) {
  const lib = await import("pdfjs-dist/build/pdf.mjs");
  lib.GlobalWorkerOptions.workerSrc = "/ats/pdf.worker.min.mjs";
  const task = lib.getDocument({
    data: bytes,
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: true,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 12) throw new RangeError();
    let value = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      let y, x;
      for (const item of items) {
        if (!item.str) continue;
        const [, , , , left, top] = item.transform;
        if (y != null && Math.abs(y - top) > 4) value += "\n";
        else if (x != null && left > x + 1) value += " ";
        value += item.str;
        y = top;
        x = left + item.width;
        if (item.hasEOL) {
          value += "\n";
          x = y = null;
        }
        if (value.length > 60000) throw new RangeError();
      }
      value += "\n";
      page.cleanup();
    }
    return value;
  } finally {
    await task.destroy();
  }
}
export async function readCV(file) {
  if (!file.size || file.size > 5 * 1024 * 1024)
    throw Error("Choose a non-empty file up to 5 MB.");
  if (!/\.(pdf|docx)$/i.test(file.name))
    throw Error("Choose a PDF or DOCX file.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const result = /\.pdf$/i.test(file.name) ? await pdf(bytes) : word(bytes);
    if (result.length > 60000) throw new RangeError();
    return result;
  } catch (e) {
    if (e.name === "PasswordException")
      throw Error("Remove the PDF password and try again.");
    if (e instanceof RangeError)
      throw Error("Use up to 12 PDF pages and 60,000 characters.");
    throw Error(
      "Could not read this file. Export a fresh PDF or DOCX, or paste the text.",
    );
  }
}
