import type { MetadataRoute } from "next";

const baseUrl = "https://wellstreakai.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/dashboard/", "/admin/", "/auth/", "/*?*session*", "/*?*token*"],
        crawlDelay: 1,
      },
      {
        userAgent: "GPTBot",
        allow: ["/blog/", "/about", "/pricing", "/contact", "/hire-ai-employee", "/tools", "/tools/"],
        disallow: ["/api/", "/dashboard/", "/admin/"],
      },
    ],
    sitemap: [`${baseUrl}/sitemap-index.xml`, `${baseUrl}/sitemap.xml`],
    host: baseUrl,
  };
}
