import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { createServer, defineConfig, type ResolvedConfig } from 'vite';

import { blogPath, legacyBlogRedirects, posts } from './src/lib/blog';
import { cases } from './src/lib/cases';
import { localizedPath, siteLanguages, sitePages } from './src/lib/language';
import { resolvePageMeta, type PageMeta } from './src/lib/seo';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
})[character]!);

function replaceRequired(html: string, pattern: RegExp, replacement: string, label: string) {
  if (!pattern.test(html)) throw new Error(`Missing required ${label} in index.html`);
  return html.replace(pattern, () => replacement);
}

function alternateLinks({ pt, en, xDefault }: NonNullable<PageMeta['alternates']>) {
  return [['pt-BR', pt], ['en', en], ['x-default', xDefault]];
}

function sitemap(pages: { meta: PageMeta; lastmod: string }[]) {
  const urls = pages.map(({ meta, lastmod }) => {
    const links = alternateLinks(meta.alternates!).map(([lang, href]) =>
      `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeHtml(href)}" />`,
    );
    return [
      '  <url>',
      `    <loc>${escapeHtml(meta.canonical)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      ...links,
      '  </url>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

function withPageMeta(html: string, meta: PageMeta) {
  const replace = (pattern: RegExp, value: string, label: string) => {
    html = replaceRequired(html, pattern, value, label);
  };
  const tag = (attribute: 'name' | 'property', key: string, value: string) =>
    replace(
      new RegExp(`<meta ${attribute}="${key}" content="[^"]*" \\/>`),
      `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`,
      `${attribute}="${key}" meta tag`,
    );

  replace(/<html lang="[^"]*">/, `<html lang="${meta.locale === 'pt_BR' ? 'pt-BR' : 'en'}">`, 'html lang');
  replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(meta.title)}</title>`, 'title tag');
  replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`, 'canonical link');
  tag('name', 'description', meta.description);
  tag('name', 'robots', meta.robots);
  tag('property', 'og:title', meta.title);
  tag('property', 'og:description', meta.description);
  tag('property', 'og:type', meta.type);
  tag('property', 'og:url', meta.canonical);
  tag('property', 'og:locale', meta.locale);
  tag('property', 'og:image', meta.image);
  tag('property', 'og:image:alt', meta.imageAlt);
  tag('name', 'twitter:title', meta.title);
  tag('name', 'twitter:description', meta.description);
  tag('name', 'twitter:image', meta.image);
  tag('name', 'twitter:image:alt', meta.imageAlt);
  const additions = [
    ...(meta.alternates ? alternateLinks(meta.alternates).map(([hreflang, href]) =>
      `<link data-aureon-hreflang rel="alternate" hreflang="${hreflang}" href="${escapeHtml(href)}" />`,
    ) : []),
    ...(meta.schema ? [
      `<script id="article-jsonld" type="application/ld+json">${JSON.stringify(meta.schema).replace(/</g, '\\u003c')}</script>`,
    ] : []),
  ];
  if (additions.length) replace(/<\/head>/, `  ${additions.join('\n  ')}\n</head>`, 'closing head tag');
  return html;
}

function redirectHtml(target: string, base: string) {
  const path = `${base.replace(/\/$/, '')}${target}`;
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex,follow" />
    <meta http-equiv="refresh" content="0;url=${escapeHtml(path)}" />
    <link rel="canonical" href="${escapeHtml(`https://aureondigital.co${target}`)}" />
    <title>Redirecionando | AUREON</title>
  </head>
  <body><p>Conteúdo movido. <a href="${escapeHtml(path)}">Continuar para o artigo</a>.</p></body>
</html>
`;
}

let buildConfig: ResolvedConfig;

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/aureon-digital/' : '/',
  plugins: [
    react(),
    {
      name: 'prerender',
      apply: 'build',
      configResolved(config) {
        buildConfig = config;
      },
      async writeBundle() {
        const { root, base, mode, build } = buildConfig;
        const outDir = resolve(root, build.outDir);
        const html = readFileSync(resolve(outDir, 'index.html'), 'utf8');
        const routes = [
          ...[...sitePages, ...cases.map(item => `/cases/${item.id}`)].flatMap(path =>
            siteLanguages.map(lang => ({ route: localizedPath(path, lang), lastmod: '2026-12-01' })),
          ),
          ...posts.flatMap(post => siteLanguages.map(lang => ({ route: blogPath(post, lang), lastmod: post.modified }))),
        ].map(page => ({ ...page, meta: resolvePageMeta(page.route) }));
        const writeRoute = (route: string, page: string) => {
          const directory = resolve(outDir, route.slice(1));
          mkdirSync(directory, { recursive: true });
          writeFileSync(resolve(directory, 'index.html'), page);
        };
        const renderer = await createServer({
          configFile: false, root, base, mode, plugins: [react()],
          server: { middlewareMode: true, watch: null, ws: false },
          appType: 'custom',
        });
        try {
          const { render } = await renderer.ssrLoadModule('/src/entry-server.tsx') as {
            render: (pathname: string, year: number) => string;
          };
          const year = new Date().getFullYear();
          for (const { route, meta } of routes) {
            const pathname = `${base.replace(/\/$/, '')}${route}`;
            const content = render(pathname, year);
            const page = withPageMeta(html, meta);
            writeRoute(route, replaceRequired(
              page,
              /<div id="root"><\/div>/,
              `<div id="root" data-prerender-path="${escapeHtml(pathname.replace(/\/+$/, '') || '/')}" data-prerender-year="${year}">${content}</div>`,
              'root element',
            ));
          }
        } finally {
          await renderer.close();
        }
        for (const [route, target] of Object.entries(legacyBlogRedirects)) {
          writeRoute(route, redirectHtml(target, base));
        }
        writeFileSync(resolve(outDir, 'sitemap.xml'), sitemap(routes));
        writeFileSync(resolve(outDir, '404.html'), html);
      },
    },
  ],
});
