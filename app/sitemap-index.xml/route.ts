import { getSitemapChunkUrls, SITE_BASE_URL } from "@/lib/site-discovery";

export const revalidate = 3600;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const now = new Date().toISOString();
  const chunks = getSitemapChunkUrls();
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <sitemap><loc>${escapeXml(`${SITE_BASE_URL}/sitemap.xml`)}</loc><lastmod>${now}</lastmod></sitemap>`,
    ...chunks.map((url) => `  <sitemap><loc>${escapeXml(url)}</loc><lastmod>${now}</lastmod></sitemap>`),
    "</sitemapindex>",
  ].join("");

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
