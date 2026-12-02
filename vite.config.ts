import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { compile } from 'sass';
import { createServer, defineConfig, type ResolvedConfig } from 'vite';

import { blogPath, legacyBlogRedirects, posts } from './src/lib/blog';
import { cases } from './src/lib/cases';
import { localizedPath, routeLanguage, siteLanguages, sitePages } from './src/lib/language';
import { resolvePageMeta, type PageMeta, type SiteLang } from './src/lib/seo';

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
    '<?xml-stylesheet type="text/css" href="sitemap.css"?>',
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
  for (const dimension of ['width', 'height'] as const) {
    const key = `og:image:${dimension}`;
    if (meta.imageSize) tag('property', key, String(meta.imageSize[dimension]));
    else replace(new RegExp(`^[ \\t]*<meta property="${key}" content="[^"]*" \\/>\\r?\\n`, 'm'), '', key);
  }
  tag('name', 'twitter:title', meta.title);
  tag('name', 'twitter:description', meta.description);
  tag('name', 'twitter:image', meta.image);
  tag('name', 'twitter:image:alt', meta.imageAlt);
  const additions = [
    ...(meta.alternates ? alternateLinks(meta.alternates).map(([hreflang, href]) =>
      `<link data-aureon-hreflang rel="alternate" hreflang="${hreflang}" href="${escapeHtml(href)}" />`,
    ) : []),
    ...Object.entries({ 'article-jsonld': meta.schema, 'page-jsonld': meta.structuredData }).flatMap(([id, schema]) =>
      schema ? [`<script id="${id}" type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`] : [],
    ),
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

const redirects = {
  ...legacyBlogRedirects,
  ...Object.fromEntries(posts.flatMap(post => siteLanguages.flatMap(lang => {
    const target = blogPath(post, lang);
    const alias = localizedPath(blogPath(post, lang === 'pt' ? 'en' : 'pt'), lang);
    return alias === target ? [] : [[alias, target]];
  }))),
};

const routes = [
  ...[...sitePages, ...cases.map(item => `/cases/${item.id}`)].flatMap(path =>
    siteLanguages.map(lang => ({ route: localizedPath(path, lang), lastmod: '2026-12-01' })),
  ),
  ...posts.flatMap(post => siteLanguages.map(lang => ({ route: blogPath(post, lang), lastmod: post.modified }))),
].map(page => ({ ...page, meta: resolvePageMeta(page.route) }));

const pathKey = (path: string) => path.replace(/\/+$/, '') || '/';
const canonicalRoutes = new Map(routes.map(({ route }) => [pathKey(route).toLowerCase(), route]));
const escapePattern = (path: string) => path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const errorDocuments = { pt: '404.html', en: 'en/404.html' } as const;

function apacheRedirects() {
  return [
    ...Object.entries(redirects).map(([alias, target]) =>
      `RewriteRule ^${escapePattern(alias.slice(1))}/?$ ${target} [NC,R=301,L]`,
    ),
    ...routes.filter(({ route }) => route !== '/').flatMap(({ route }) => [
      `RewriteCond %{REQUEST_URI} !^${escapePattern(pathKey(route))}${route.endsWith('/') ? '/' : '/?'}$`,
      `RewriteRule ^${escapePattern(pathKey(route).slice(1))}/?$ ${route} [NC,R=301,L]`,
    ]),
  ].join('\n');
}

let buildConfig: ResolvedConfig;

function deferHomeStyles(html: string) {
  const stylesheet = /<link rel="stylesheet"[^>]*>/;
  const link = html.match(stylesheet)?.[0];
  if (!link) throw new Error('Missing stylesheet to defer on the home page');
  return html.replace(stylesheet, `${link.replace('rel="stylesheet"', 'rel="stylesheet" media="print" onload="this.media=\'all\'"')}<noscript>${link}</noscript>`);
}

export default defineConfig(({ isPreview }) => ({
  base: process.env.GITHUB_PAGES === 'true' ? '/aureon-digital/' : '/',
  appType: isPreview ? 'mpa' : 'spa',
  plugins: [
    react(),
    {
      name: 'critical-css',
      transformIndexHtml(html, { server }) {
        const { root, base } = server?.config ?? buildConfig;
        const { css } = compile(resolve(root, 'src/styles/critical.scss'), { style: 'compressed' });
        const rebased = css.replaceAll('/fonts/', `${base}fonts/`);
        return replaceRequired(html, /<!-- Critical CSS -->/, `<style>${rebased}</style>`, 'critical CSS marker');
      },
    },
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
          const { render, renderNotFound } = await renderer.ssrLoadModule('/src/entry-server.tsx') as {
            render: (pathname: string, year: number) => string;
            renderNotFound: (lang: SiteLang) => string;
          };
          const year = new Date().getFullYear();
          for (const { route, meta } of routes) {
            const pathname = `${base.replace(/\/$/, '')}${route}`;
            const content = render(pathname, year);
            if (/<!--\$[?!]-->/.test(content)) throw new Error(`Unresolved prerendered boundary for ${route}`);
            if ((route === '/' || route === '/en/') && !/data-home-hero[^>]*>[\s\S]*?<h1[^>]*><span[^>]*>[^<]+/.test(content)) {
              throw new Error(`Missing prerendered hero heading for ${route}`);
            }
            const page = withPageMeta(route === '/' || route === '/en/' ? deferHomeStyles(html) : html, meta);
            writeRoute(route, replaceRequired(
              page,
              /<div id="root"><\/div>/,
              `<div id="root" data-prerender-path="${escapeHtml(pathKey(pathname))}" data-prerender-year="${year}">${content}</div>`,
              'root element',
            ));
          }
          for (const lang of siteLanguages) {
            const path = errorDocuments[lang];
            let fallback = withPageMeta(html, resolvePageMeta(`/${path}`));
            fallback = replaceRequired(fallback, /<script type="module"[^>]*><\/script>/, '', 'main module script');
            fallback = replaceRequired(fallback, /<link rel="canonical"[^>]*\/>/, '', 'canonical link');
            fallback = replaceRequired(fallback, /<div id="root"><\/div>/, `<div id="root">${renderNotFound(lang)}</div>`, 'root element');
            writeFileSync(resolve(outDir, path), fallback);
          }
        } finally {
          await renderer.close();
        }
        for (const [route, target] of Object.entries(redirects)) {
          writeRoute(route, redirectHtml(target, base));
        }
        writeFileSync(resolve(outDir, 'sitemap.xml'), sitemap(routes));
        const htaccess = resolve(outDir, '.htaccess');
        writeFileSync(htaccess, replaceRequired(
          readFileSync(htaccess, 'utf8'),
          /^# Route redirects are generated here at build time\.$/m,
          apacheRedirects(),
          'Apache redirect marker',
        ));
      },
    },
    {
      name: 'preview-static-routes',
      configurePreviewServer(server) {
        const { base, root, build } = server.config;
        const prefix = base.replace(/\/$/, '');
        const fallbacks = {
          pt: readFileSync(resolve(root, build.outDir, errorDocuments.pt)),
          en: readFileSync(resolve(root, build.outDir, errorDocuments.en)),
        };

        server.middlewares.use((req, res, next) => {
          if (req.method !== 'GET' && req.method !== 'HEAD') return next();
          const url = new URL(req.url ?? '/', 'http://localhost');
          if (!url.pathname.startsWith(base)) return next();
          const relative = url.pathname.slice(prefix.length);
          const path = pathKey(relative);
          const route = canonicalRoutes.get(path.toLowerCase());
          const redirect = redirects[path.toLowerCase()] ?? (
            route && relative !== route ? route : undefined
          );

          if (redirect) {
            res.writeHead(301, { Location: `${prefix}${redirect}${url.search}` }).end();
            return;
          }
          if (route) req.url = `${prefix}${pathKey(route) === '/' ? '/' : `${pathKey(route)}/`}index.html${url.search}`;
          next();
        });

        return () => {
          server.middlewares.use((req, res) => {
            const { pathname } = new URL(req.url ?? '/', 'http://localhost');
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(req.method === 'HEAD' ? undefined : fallbacks[routeLanguage(pathname)]);
          });
        };
      },
    },
  ],
}));
