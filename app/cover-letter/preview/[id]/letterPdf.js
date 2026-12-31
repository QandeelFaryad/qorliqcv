import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { COVER_LETTER_TEMPLATES, CoverLetterDocument } from "@/components/cover-letter/CoverLetterDocument";
import { formattedNodes } from "../../create/formattedNodes";
import { printStyles } from "../../printStyles";

export function savedSnapshot(letter) {
  const template = COVER_LETTER_TEMPLATES.find(item => item.id === letter.templateId);
  if (!template) throw new Error("Cover letter template is unavailable.");
  return printSnapshot(letter, template);
}

// Resolve container units and the site's CSS at one paper width on every device.
export async function printSnapshot(letter, template) {
  const host = document.createElement("div");
  host.className = "site-ui";
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;text-size-adjust:none;-webkit-text-size-adjust:none";
  document.body.append(host);
  const root = createRoot(host);
  try {
    const data = { ...letter };
    if (letter.bodyHtml) {
      const source = document.createElement("template");
      source.innerHTML = letter.bodyHtml;
      data.formattedBody = formattedNodes(source.content);
    }
    flushSync(() => root.render(
      <div className="cl-paper"><CoverLetterDocument template={template} data={data} /></div>
    ));
    const paper = host.firstElementChild.firstElementChild;
    paper.getBoundingClientRect();
    await document.fonts.ready;

    const styles = new Map();
    function capture(node) {
      if (node.nodeType === 3) return node.data;
      const css = getComputedStyle(node);
      const values = printStyles.map(name => {
        // Text must remain free to flow across page breaks.
        if (name === "height" && node.hasChildNodes() && !node.classList.contains("h-[14cqw]")) return "auto";
        return css.getPropertyValue(name);
      });
      const key = JSON.stringify(values);
      if (!styles.has(key)) styles.set(key, styles.size);
      return [node.localName, styles.get(key), Array.from(node.childNodes, capture)];
    }
    const tree = capture(paper);
    return { tree, styles: Array.from(styles.keys(), key => JSON.parse(key)) };
  } finally {
    root.unmount();
    host.remove();
  }
}
