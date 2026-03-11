import type { MetadataRoute } from "next";
import { getAllBlogPosts } from "@/lib/blog";
import { getDistributionDynamicRoutes, getDistributionStaticRoutes } from "@/lib/growth-distribution";
import { getAllSeoLandingPages, getSeoToolPages } from "@/lib/seo-expansion";

const baseUrl = "https://wellstreakai.com";
const CHUNK_SIZE = 40000;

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
  "/ai-employee-demo",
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
  "/demo-transcripts",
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
  ...getDistributionStaticRoutes(),
];

function buildSitemapEntries(): MetadataRoute.Sitemap {
  const now = new Date();
  const uniqueStaticRoutes = Array.from(new Set(publicRoutes));

  const staticEntries: MetadataRoute.Sitemap = uniqueStaticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : route === "/pricing" || route === "/blog" || route === "/tools" ? 0.9 : 0.7,
  }));

  const blogEntries: MetadataRoute.Sitemap = getAllBlogPosts().map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const seoLandingEntries: MetadataRoute.Sitemap = getAllSeoLandingPages().map((page) => ({
    url: `${baseUrl}/${page.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const toolEntries: MetadataRoute.Sitemap = getSeoToolPages().map((tool) => ({
    url: `${baseUrl}/tools/generators/${tool.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const distributionEntries: MetadataRoute.Sitemap = getDistributionDynamicRoutes().map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.76,
  }));

  return [...staticEntries, ...blogEntries, ...seoLandingEntries, ...toolEntries, ...distributionEntries];
}

const ALL_ENTRIES = buildSitemapEntries();

export async function generateSitemaps() {
  const total = Math.ceil(ALL_ENTRIES.length / CHUNK_SIZE);
  return Array.from({ length: total }, (_, id) => ({ id }));
}

export default async function sitemap({ id }: { id: number }): Promise<MetadataRoute.Sitemap> {
  const start = id * CHUNK_SIZE;
  return ALL_ENTRIES.slice(start, start + CHUNK_SIZE);
}
