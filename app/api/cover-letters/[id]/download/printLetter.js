import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { printStyles } from "../../../../cover-letter/printStyles";

async function launchOptions() {
  if (process.platform === "linux") {
    const { default: chromium } = await import("@sparticuz/chromium");
    return { args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" };
  }
  const executablePath = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find(file => file && existsSync(file));
  return { executablePath, headless: true, args: ["--disable-background-networking", "--disable-gpu"] };
}

// Keep the preview's native fonts where available and supply matching metrics on Linux.
async function fontRules() {
  const rules = [];
  for (const [family, fallback] of [["Arial", "arimo"], ["Georgia", "gelasio"]]) {
    for (const weight of [400, 700]) {
      for (const style of ["normal", "italic"]) {
        const file = fallback + "-latin-" + weight + "-" + style + ".woff2";
        const font = await readFile(path.join(process.cwd(), "node_modules/@fontsource", fallback, "files", file));
        const face = family + (weight === 700 ? " Bold" : "") + (style === "italic" ? " Italic" : "");
        rules.push(`@font-face{font-family:${family};font-weight:${weight};font-style:${style};
          src:local("${face}"),url(data:font/woff2;base64,${font.toString("base64")}) format("woff2")}`);
      }
    }
  }
  return rules.join("\n");
}

export async function printLetter(snapshot) {
  const browser = await puppeteer.launch(await launchOptions());
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setViewport({ width: 794, height: 1123 });
    await page.setContent(`<!DOCTYPE html><meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
      <title>Cover letter</title><style>
        ${await fontRules()}
        @page { size: 794px 1123px; margin: 48px 0; }
        @page:first { margin: 0; }
        * { margin:0; padding:0; print-color-adjust:exact; orphans:2; widows:2; }
        body > div > div { min-height:1122px; }
        header,li { break-inside:avoid; }
      </style><body></body>`);

    // Only create inert formatting elements. Never load user HTML, scripts or URLs.
    await page.evaluate(async ({ tree, styles }, properties) => {
      const tags = new Set(["div","header","p","h3","span","a","br","b","i","strong","em","u","s","strike","ul","ol","li"]);
      function build(node, depth) {
        if (typeof node === "string") return document.createTextNode(node);
        const [tag, index, children] = node;
        if (!tags.has(tag) || depth > 100 || !Array.isArray(styles[index])) throw Error("Invalid layout");
        const element = document.createElement(tag);
        properties.forEach((name, i) => {
          const value = styles[index][i];
          if (typeof value === "string" && value.length < 256) element.style.setProperty(name, value);
        });
        for (const child of children) element.append(build(child, depth + 1));
        return element;
      }
      document.body.append(build(tree, 0));
      document.body.getBoundingClientRect();
      await document.fonts.ready;
    }, snapshot, printStyles);
    return await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: false });
  } finally {
    await browser.close();
  }
}
