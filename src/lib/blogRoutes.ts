export type BlogLang = 'pt' | 'en';

export const blogSlugs = {
  'geo-intro': { pt: 'o-que-e-geo', en: 'what-is-geo' },
  'website-conversion': { pt: 'site-que-converte', en: 'website-conversion-strategy' },
  'seo-geo': { pt: 'seo-geo-busca-ia', en: 'seo-geo-ai-search' },
  performance: { pt: 'performance-core-web-vitals', en: 'performance-core-web-vitals' },
  'strategic-redesign': { pt: 'quando-redesenhar-site', en: 'when-to-redesign-website' },
};

export const blogIndexPath = (lang: BlogLang) => (lang === 'en' ? '/en/blog' : '/blog');

export function pairedBlogPath(pathname: string, targetLang: BlogLang) {
  const match = pathname.match(/^\/(en\/)?blog(?:\/([^/]+))?\/?$/i);
  if (!match) return null;
  const currentLang = match[1] ? 'en' : 'pt';
  const slug = match[2]?.toLowerCase();
  const pair = Object.values(blogSlugs).find(slugs => slugs[currentLang] === slug);
  return pair ? `${blogIndexPath(targetLang)}/${pair[targetLang]}` : blogIndexPath(targetLang);
}
