import { withWorkflow } from "workflow/next";

/** @type {import('next').NextConfig} */

const nextConfig = {
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/api/cover-letters/*/download": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./node_modules/@fontsource/{arimo,gelasio}/files/*-latin-{400,700}-*.woff2",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/dyr4xwyhf/**",
      },
    ],
  },
};

export default withWorkflow(nextConfig);