import type { MetadataRoute } from "next";
import { getAllBlogPosts } from "@/lib/blog";

const baseUrl = "https://wellstreakai.com";

const publicRoutes = [
  "/",
  "/about",
  "/blog",
  "/blog/performance",
  "/pricing",
  "/hire-ai-employee",
  "/ai-sales-employee",
  "/ai-hr-automation",
  "/ai-support-automation",
  "/ai-employee-roi-calculator",
  "/ai-workforce-cost-comparison",
  "/ai-readiness-audit",
  "/free-ai-operations-checklist",
  "/tools",
  "/tools/fast/revenue-leakage-mini",
  "/tools/fast/conversion-lift",
  "/tools/fast/payroll-efficiency",
  "/tools/fast/response-impact",
  "/tools/fast/ai-cost-comparison",
  "/tools/deep/advanced-revenue-audit",
  "/tools/deep/operational-maturity",
  "/tools/deep/ai-readiness",
  "/tools/deep/sales-efficiency",
  "/demo",
  "/contact",
  "/support",
  "/security",
  "/login",
  "/signup",
  "/legal/privacy",
  "/legal/terms",
  "/legal/terms-of-service",
  "/legal/dpa",
  "/legal/cookies",
  "/legal/acceptable-use",
  "/legal/referral-terms",
  "/legal/refund",
  "/meta-demo",
  "/meta-review",
  "/meta-review/deletion-status",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = publicRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : route === "/pricing" || route === "/blog" ? 0.9 : 0.7,
  }));

  const blogEntries: MetadataRoute.Sitemap = getAllBlogPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...blogEntries];
}
