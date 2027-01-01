// sitemap. 예전 tools/lang_pages.py 출력과 같은 모양
import { HREFLANG, NO_INDEX, PAGES, langsOf, rootLang, url } from '../lib/langs';

export function GET() {
  const items: string[] = [];
  for (const page of PAGES) {
    if (NO_INDEX.has(page)) continue;
    let links = langsOf(page).map((l) => `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l] ?? l}" href="${url(l, page)}"/>`).join('\n');
    links += `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${url(rootLang(page), page)}"/>`;
    for (const l of langsOf(page)) items.push(`  <url>\n    <loc>${url(l, page)}</loc>\n${links}\n  </url>`);
  }
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + items.join('\n') + '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
