import type { MetadataRoute } from "next";
import { getAllBlogPosts } from "@/lib/blog";
import { getDistributionDynamicRoutes, getDistributionStaticRoutes } from "@/lib/growth-distribution";
import { getAllSeoLandingPages, getSeoToolPages } from "@/lib/seo-expansion";

export const SITE_BASE_URL = "https://wellstreakai.com";
export const SITEMAP_CHUNK_SIZE = 10000;

export const PUBLIC_ROUTES = [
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
  "/seo/categories",
  "/seo/latest",
  "/seo/trending",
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

export function buildSitemapEntries(): MetadataRoute.Sitemap {
  const now = new Date();
  const uniqueStaticRoutes = Array.from(new Set(PUBLIC_ROUTES));

  const staticEntries: MetadataRoute.Sitemap = uniqueStaticRoutes.map((route) => ({
    url: `${SITE_BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : route === "/pricing" || route === "/blog" || route === "/tools" ? 0.9 : 0.7,
  }));

  const blogEntries: MetadataRoute.Sitemap = getAllBlogPosts().map((post) => ({
    url: `${SITE_BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const seoLandingEntries: MetadataRoute.Sitemap = getAllSeoLandingPages().map((page) => ({
    url: `${SITE_BASE_URL}/${page.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const toolEntries: MetadataRoute.Sitemap = getSeoToolPages().map((tool) => ({
    url: `${SITE_BASE_URL}/tools/generators/${tool.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const distributionEntries: MetadataRoute.Sitemap = getDistributionDynamicRoutes().map((route) => ({
    url: `${SITE_BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.76,
  }));

  return [...staticEntries, ...blogEntries, ...seoLandingEntries, ...toolEntries, ...distributionEntries];
}

export function getAllDiscoveredUrls() {
  return buildSitemapEntries().map((entry) => entry.url);
}

export function getSitemapChunkUrls() {
  const total = Math.ceil(buildSitemapEntries().length / SITEMAP_CHUNK_SIZE);
  return Array.from({ length: total }, (_, id) => `${SITE_BASE_URL}/sitemap/${id}.xml`);
}
