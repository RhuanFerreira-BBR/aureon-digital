import { access, readFile } from 'node:fs/promises';
import { argv } from 'node:process';
import { setTimeout } from 'node:timers/promises';
import { URL } from 'node:url';

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

const html = await readFile('dist/index.html', 'utf8');
const rootErrorRules = await readFile('dist/.htaccess', 'utf8');
const englishErrorRules = await readFile('dist/en/.htaccess', 'utf8');
const assets = [
  { path: html.match(/<script\b[^>]*\bsrc="([^"]+\.js)"/)?.[1], type: /^(?:text|application)\/(?:x-)?javascript(?:;|$)/i },
  { path: html.match(/<link\b[^>]*\bhref="([^"]+\.css)"/)?.[1], type: /^text\/css(?:;|$)/i },
];

requireCondition(html.includes('data-prerender-path="/"'), 'Hostinger build must contain prerendered HTML for the domain root');
requireCondition(rootErrorRules.includes('ErrorDocument 404 /404.html'), 'Hostinger root 404 must use the Portuguese error page');
requireCondition(englishErrorRules.includes('ErrorDocument 404 /en/404.html'), 'Hostinger English 404 must use the English error page');
for (const { path } of assets) {
  requireCondition(path && /^\/assets\/[\w-]+\.(?:js|css)$/.test(path), `Hostinger build has an invalid asset path: ${path}`);
  await access(`dist${path}`);
}

const origin = argv[2];
if (origin) {
  const fetchPage = (path) => globalThis.fetch(new URL(path, origin), {
    headers: { 'Cache-Control': 'no-cache' },
    signal: globalThis.AbortSignal.timeout(10_000),
  });

  async function verifyLive() {
    const nonce = Date.now();
    const home = await fetchPage(`/?deploy_check=${nonce}`);
    const document = await home.text();
    requireCondition(home.ok && document.includes('data-prerender-path="/"'), 'The live homepage is not the prerendered root build');

    for (const { path, type } of assets) {
      requireCondition(document.includes(`"${path}"`), `The live homepage does not reference ${path}`);
      const response = await fetchPage(path);
      const contentType = response.headers.get('content-type') ?? '';
      await response.body?.cancel();
      requireCondition(response.ok && type.test(contentType), `${path} returned HTTP ${response.status} with ${contentType}`);
    }

    for (const [prefix, lang] of [['/', 'pt-BR'], ['/en/', 'en']]) {
      const path = `${prefix}__seo_deploy_missing__-${nonce}`;
      const missing = await fetchPage(path);
      const fallback = await missing.text();
      requireCondition(
        missing.status === 404 && fallback.includes('noindex,follow') && fallback.includes(`<html lang="${lang}">`),
        `${path} returned HTTP ${missing.status} or the wrong error page`,
      );
    }

    const favicon = await fetchPage('/favicon.ico');
    await favicon.body?.cancel();
    requireCondition(favicon.ok, `Favicon returned HTTP ${favicon.status}`);
  }

  for (let attempt = 1; ; attempt++) {
    try {
      await verifyLive();
      break;
    } catch (error) {
      if (attempt === 5) throw error;
      globalThis.console.log(`Waiting for Hostinger: ${error.message}`);
      await setTimeout(5_000);
    }
  }
}

globalThis.console.log(origin ? 'Hostinger homepage, JS, CSS and HTTP 404 verified.' : 'Hostinger root build verified.');
