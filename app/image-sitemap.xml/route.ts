import { lastUpdated, siteContent } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-static";

const escapeXml = (text: string) => text.replace(/[<>&"']/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character]!);

// Next 14's metadata sitemap does not support image entries, so expose this
// supplementary sitemap while retaining the existing public-page sitemap.
export function GET() {
  const home = `${siteContent.person.website.replace(/\/$/, "")}/`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${escapeXml(home)}</loc>
    <lastmod>${lastUpdated}</lastmod>
    <image:image>
      <image:loc>${escapeXml(absoluteUrl(siteContent.person.image))}</image:loc>
    </image:image>
  </url>
</urlset>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=3600",
    },
  });
}
