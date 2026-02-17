import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  reactCompiler: true,
  turbopack: {
    root: process.cwd(),
  },
  async redirects() {
    const canonicalHost = process.env.CANONICAL_HOST;
    const enforceCanonical = (process.env.ENFORCE_CANONICAL_HOST ?? "false").toLowerCase() === "true";
    if (!canonicalHost || !enforceCanonical) {
      return [];
    }

    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: `((?!${canonicalHost.replaceAll(".", "\\.")}).*)`,
          },
        ],
        destination: `https://${canonicalHost}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
