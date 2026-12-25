import { withWorkflow } from "workflow/next";

/** @type {import('next').NextConfig} */

const nextConfig = {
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