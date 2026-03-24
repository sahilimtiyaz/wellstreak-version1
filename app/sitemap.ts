import type { MetadataRoute } from "next";
import { buildSitemapEntries, SITEMAP_CHUNK_SIZE } from "@/lib/site-discovery";

const ALL_ENTRIES = buildSitemapEntries();

export async function generateSitemaps() {
  const total = Math.ceil(ALL_ENTRIES.length / SITEMAP_CHUNK_SIZE);
  return Array.from({ length: total }, (_, id) => ({ id }));
}

export default async function sitemap({ id }: { id: number }): Promise<MetadataRoute.Sitemap> {
  const start = id * SITEMAP_CHUNK_SIZE;
  return ALL_ENTRIES.slice(start, start + SITEMAP_CHUNK_SIZE);
}
