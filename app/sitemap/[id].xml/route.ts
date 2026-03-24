import { buildSitemapEntries, SITEMAP_CHUNK_SIZE } from "@/lib/site-discovery";

export const revalidate = 3600;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(_request: Request, context: { params: Promise<{ id?: string }> }) {
  const { id } = await context.params;
  const chunkId = Number.parseInt(id ?? "", 10);
  if (!Number.isFinite(chunkId) || chunkId < 0) {
    return new Response("Not found", { status: 404 });
  }

  const allEntries = buildSitemapEntries();
  const start = chunkId * SITEMAP_CHUNK_SIZE;
  const chunk = allEntries.slice(start, start + SITEMAP_CHUNK_SIZE);

  if (chunk.length === 0) {
    return new Response("Not found", { status: 404 });
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...chunk.map(
      (entry) => {
        const lastModified = entry.lastModified
          ? new Date(entry.lastModified).toISOString()
          : new Date().toISOString();
        return `<url><loc>${escapeXml(entry.url)}</loc><lastmod>${lastModified}</lastmod></url>`;
      },
    ),
    "</urlset>",
  ].join("");

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
