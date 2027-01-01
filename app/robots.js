import { restrictedPaths, siteOrigin } from "../lib/siteRoutes";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: restrictedPaths,
    },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
