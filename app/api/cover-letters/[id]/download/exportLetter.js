import { parseFragment } from "parse5";
import { formattedNodes } from "@/app/cover-letter/create/formattedNodes";
import { bindLetter, CoverLetterDocument } from "@/components/cover-letter/CoverLetterDocument";

// Adapt saved editor markup to the same allowed tags used by the live preview.
function editorBody(html) {
  function convert(node, parentElement) {
    if (node.nodeName === "#text") return { nodeType: 3, data: node.value, textContent: node.value };
    const element = { nodeType: 1, localName: node.tagName, parentElement };
    element.childNodes = node.childNodes?.filter(child => child.nodeName !== "#comment")
      .map(child => convert(child, element)) || [];
    element.children = element.childNodes.filter(child => child.nodeType === 1);
    element.textContent = element.childNodes.map(child => child.textContent).join("");
    if (node.tagName === "a") {
      const href = node.attrs.find(item => item.name === "href")?.value;
      if (/^https?:\/\//i.test(href)) {
        element.href = href;
        element.protocol = href.split(":")[0].toLowerCase() + ":";
      }
    }
    return element;
  }
  return convert(parseFragment(html));
}

// The browser supplies layout measurements, never the document's printable text.
export function verifiedSnapshot(snapshot, letter, template) {
  const data = { ...letter };
  if (letter.bodyHtml) data.formattedBody = formattedNodes(editorBody(letter.bodyHtml));
  function flatten(value) {
    if (value == null || typeof value === "boolean" || value === "") return [];
    if (Array.isArray(value)) return value.flatMap(flatten);
    if (typeof value === "string" || typeof value === "number") return [String(value)];
    const { type, props } = value;
    if (typeof type === "function") return flatten(type(props));
    if (typeof type !== "string") return flatten(props.children);
    return [{ tag: type, children: flatten(props.children) }];
  }
  function bind(expected, actual) {
    if (typeof expected === "string") return expected;
    if (!Array.isArray(actual) || expected.tag !== actual[0] ||
        !Number.isInteger(actual[1]) || !Array.isArray(actual[2]) ||
        actual[2].length !== expected.children.length) throw Error("Layout mismatch");
    return [expected.tag, actual[1], expected.children.map((child, i) => bind(child, actual[2][i]))];
  }
  const [root] = flatten(CoverLetterDocument({ template, data }));
  return { tree: bind(root, snapshot.tree), styles: snapshot.styles };
}

function bodyLines(nodes) {
  const lines = [];
  let runs = [];
  function flush() {
    if (runs.length) lines.push(runs);
    runs = [];
  }
  function visit(node, style = {}) {
    if (node.nodeType === 3) {
      node.data.split(/\r?\n/).forEach((text, i) => {
        if (i) flush();
        if (text) runs.push({ text, ...style });
      });
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (["script","style","iframe","object","svg"].includes(tag)) return;
    if (tag === "br") return flush();
    const block = ["header", "div", "p", "h3", "ul", "ol", "li"].includes(tag);
    if (block) flush();
    if (tag === "li") {
      const list = node.parentElement;
      const marker = list.localName === "ol" ? (Array.from(list.children).indexOf(node) + 1) + ". " : "\u2022 ";
      runs.push({ text: marker });
    }
    const next = { ...style };
    if (["b", "strong", "h3"].includes(tag)) next.bold = true;
    if (["i", "em"].includes(tag)) next.italics = true;
    if (["u", "a"].includes(tag)) next.underline = {};
    if (["s", "strike"].includes(tag)) next.strike = true;
    if (tag === "a" && node.href) next.href = node.href;
    for (const child of node.childNodes) visit(child, next);
    if (block) flush();
  }
  for (const node of nodes) visit(node);
  return lines;
}


function content(letter, template) {
  const c = bindLetter(template, letter);
  const lines = [];
  const add = (text, style = {}) => {
    if (text?.trim()) lines.push([{ text: text.trim(), ...style }]);
  };
  add(c.signature, { heading: true, bold: true });
  add(c.role, { header: true, bold: true });
  add(c.contact, { header: true });
  add(c.date);
  add(c.recipient, { bold: true });
  add(c.company);
  add(c.greeting);

  let body = [];
  if (letter.bodyHtml) {
    const source = editorBody(letter.bodyHtml);
    // Use rich formatting only when it represents the saved text.
    const compact = text => text.replace(/\s+/gu, "");
    if (!letter.body || compact(source.textContent) === compact(letter.body)) {
      body = bodyLines(source.childNodes);
    }
  }
  if (body.length) lines.push(...body);
  else c.paragraphs.forEach(text => add(text));
  if (c.closing) {
    add(c.closing);
    add(c.signature, { bold: true });
  }
  return lines;
}

async function wordFile(lines, design) {
  const { Document, ExternalHyperlink, Packer, Paragraph, TextRun } = await import("docx");
  const children = lines.map(line => new Paragraph({
    alignment: design.center && (line[0].heading || line[0].header) ? "center" : "left",
    spacing: { after: 150, line: design.lineSpacing ? Math.round(design.lineSpacing * 240) : 310, lineRule: "auto" },
    keepNext: Boolean(line[0].heading),
    widowControl: true,
    children: line.map(({ heading, header, href, ...style }) => {
      const run = new TextRun({
        ...style,
        font: design.fontFamily || (design.serif ? "Times New Roman" : "Arial"),
        size: heading ? 40 : header ? 21 : 23,
        color: heading ? design.color : "25344A",
      });
      return href ? new ExternalHyperlink({ link: href, children: [run] }) : run;
    }),
  }));
  const margin = { top: 1080, bottom: 1080, left: 1080, right: 1080 };
  const doc = new Document({ sections: [{ properties: { page: { margin } }, children }] });
  return Packer.toBuffer(doc);
}

export async function exportLetter(letter, template, format) {
  const lines = content(letter, template);
  if (format === "txt") {
    return Buffer.from(lines.map(line => line.map(run => run.text).join("")).join("\r\n\r\n"), "utf8");
  }
  return wordFile(lines, {
    color: template.color.slice(1),
    fontFamily: letter.fontFamily,
    lineSpacing: letter.lineSpacing,
    serif: ["classic", "editorial", "premium", "legal", "luxury"].includes(template.layout),
    center: ["classic", "premium", "legal", "luxury"].includes(template.layout),
  });
}
