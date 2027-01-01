import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { restrictedPaths, siteOrigin } from "../lib/siteRoutes";

export const dynamic = "force-static";

function pageSettings(path) {
  if (path === "/") return { changeFrequency: "weekly", priority: 1 };
  if (["/cv-builder", "/cover-letter", "/ats-checker"].includes(path))
    return { changeFrequency: "weekly", priority: 0.9 };
  if (path === "/pricing") return { changeFrequency: "monthly", priority: 0.8 };
  if (["/terms", "/subscription-terms", "/privacy", "/cookie-policy"].includes(path))
    return { changeFrequency: "yearly", priority: 0.3 };
  return { changeFrequency: "monthly", priority: 0.6 };
}

export default function sitemap() {
  // Public landing pages live at the root. Nested builder routes contain user data.
  const app = join(process.cwd(), "app");
  const paths = ["/"];
  for (const entry of readdirSync(app, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^[a-z0-9-]+$/.test(entry.name)) continue;
    const path = "/" + entry.name;
    if (restrictedPaths.includes(path)) continue;
    if (["js", "jsx", "ts", "tsx"].some(ext => existsSync(join(app, entry.name, "page." + ext)))) {
      paths.push(path);
    }
  }
  return paths.map(path => ({ url: siteOrigin + path, ...pageSettings(path) }));
}
