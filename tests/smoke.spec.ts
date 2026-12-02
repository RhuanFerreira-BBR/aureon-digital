import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';

import { contactHref } from '../src/lib/contact';
import { pairedBlogPath } from '../src/lib/blog';
import { cases, caseMediaUrl, caseText, disciplineLabels } from '../src/lib/cases';
import { localizedPath, routeLanguage, siteLanguages } from '../src/lib/language';
import { resolvePageMeta } from '../src/lib/seo';

test.beforeEach(async ({ context }) => {
  await context.route('https://www.googletagmanager.com/**', route => route.abort());
});

const routes = [
  '/',
  '/services',
  '/cases',
  '/cases/dove-global-aem',
  '/blog',
  '/blog/site-que-converte',
  '/about',
  '/faq',
  '/privacy',
  '/terms',
];

test('prerendered pages expose content and unique metadata without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  await context.route('https://www.googletagmanager.com/**', route => route.abort());
  try {
    const page = await context.newPage();
    for (const route of siteLanguages.flatMap(lang => routes.map(path => pairedBlogPath(path, lang) ?? localizedPath(path, lang)))) {
      await page.goto(route.endsWith('/') ? route : `${route}/`);
      const meta = resolvePageMeta(route);
      await expect(page.locator('#root main h1')).toHaveCount(1);
      await expect(page).toHaveTitle(meta.title);
      await expect(page.locator('html')).toHaveAttribute('lang', routeLanguage(route) === 'en' ? 'en' : 'pt-BR');
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', meta.locale);
      await expect(page.locator('link[hreflang="pt-BR"]')).toHaveAttribute('href', meta.alternates!.pt);
      await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', meta.alternates!.en);
      await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', meta.alternates!.pt);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', meta.description);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', meta.canonical);
    }
  } finally {
    await context.close();
  }
});

test('the locale prefix matches a full URL segment', () => {
  expect(routeLanguage('/EN/services')).toBe('en');
  expect(routeLanguage('/enquiry')).toBe('pt');
  expect(localizedPath('/#contact', 'en')).toBe('/en/#contact');
});

test('the URL wins over browser preferences and legacy storage', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'en-US' });
  await context.route('https://www.googletagmanager.com/**', route => route.abort());
  try {
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem('aureon-language', 'en'));
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Fazemos você/ })).toBeVisible();
    await page.goto('/en/');
    await expect(page.getByRole('heading', { name: /We make you/ })).toBeVisible();
  } finally {
    await context.close();
  }
});

test('language navigation preserves the page, query and fragment across reloads', async ({ page }) => {
  await page.goto('/services/?source=campaign#seo');
  await page.getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page).toHaveURL('/en/services?source=campaign#seo');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('link', { name: 'PT', exact: true }).click();
  await expect(page).toHaveURL('/services?source=campaign#seo');
});

for (const route of routes) {
  test(`renders ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('#root > div > nav')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();
    const screenshot = await page.screenshot({ fullPage: (page.viewportSize()?.width ?? 0) >= 768 });
    expect(screenshot.length).toBeGreaterThan(10_000);
  });
}

const seoCases = [
  { route: '/', title: 'AUREON | Web Design, SEO e GEO', canonical: 'https://aureondigital.co/' },
  { route: '/services', title: 'Serviços de Web Design, SEO e GEO | AUREON', canonical: 'https://aureondigital.co/services' },
  {
    route: '/blog/site-que-converte',
    title: 'Como transformar tráfego em oportunidades qualificadas | AUREON',
    canonical: 'https://aureondigital.co/blog/site-que-converte',
    image: 'https://aureondigital.co/blog/site-conversion.svg',
  },
];

test('portfolio case catalog is complete and internally valid', () => {
  expect(cases).toHaveLength(14);
  expect(new Set(cases.map(({ id }) => id)).size).toBe(14);
  expect(new Set(cases.map(({ sourceUrl }) => sourceUrl)).size).toBe(14);
  expect(cases.filter(({ featured }) => featured).map(({ client }) => client)).toEqual([
    'Dove',
    'MINI Finance Matcher',
    'Arctic Fox Hair Color',
  ]);

  const ids = new Set(cases.map(({ id }) => id));
  for (const portfolioCase of cases) {
    for (const lang of ['pt', 'en'] as const) {
      expect(caseText(portfolioCase.title, lang).length).toBeGreaterThan(20);
      expect(caseText(portfolioCase.summary, lang).length).toBeGreaterThan(40);
      expect(caseText(portfolioCase.summary, lang).length).toBeLessThanOrEqual(200);
    }

    expect(portfolioCase.highlights).toHaveLength(3);
    if (portfolioCase.deliverables) {
      expect(portfolioCase.deliverables).toHaveLength(3);
      expect(portfolioCase.metrics).toHaveLength(0);
    } else {
      expect(portfolioCase.metrics).toHaveLength(3);
    }
    expect(portfolioCase.metrics.every(({ evidence }) => ['scope', 'estimated'].includes(evidence))).toBeTruthy();
    expect(portfolioCase.disciplines.every((discipline) => disciplineLabels[discipline])).toBeTruthy();
    expect(portfolioCase.relatedCaseIds.every((relatedCaseId) => ids.has(relatedCaseId))).toBeTruthy();
  }
});

test('case media URLs support root and GitHub Pages bases', () => {
  expect(caseMediaUrl('/cases/dove-global-aem/hero.webp', '/')).toBe('/cases/dove-global-aem/hero.webp');
  expect(caseMediaUrl('/cases/dove-global-aem/hero.webp', '/aureon-digital/')).toBe(
    '/aureon-digital/cases/dove-global-aem/hero.webp',
  );
});

test('Pages subpath case media', async ({ page }) => {
  test.skip(process.env.GITHUB_PAGES !== 'true', 'requires the GitHub Pages build');

  await page.goto('/aureon-digital/cases/dove-global-aem');
  const hero = page.locator('.portfolio-case-hero-image img');
  await expect(hero).toHaveAttribute('src', '/aureon-digital/cases/dove-global-aem/hero.webp');
  await hero.scrollIntoViewIfNeeded();
  await expect(hero).toHaveJSProperty('naturalWidth', cases[0].heroImage.width);

  const heroResponse = await page.request.get(await hero.getAttribute('src') as string);
  expect(heroResponse.status()).toBe(200);

  const gallery = page.locator('.portfolio-case-gallery img');
  await expect(gallery).toHaveAttribute('src', '/aureon-digital/cases/dove-global-aem/mobile.webp');
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toHaveJSProperty('naturalWidth', cases[0].gallery[0].width);

  const galleryResponse = await page.request.get(await gallery.getAttribute('src') as string);
  expect(galleryResponse.status()).toBe(200);

  await page.goto('/aureon-digital/');
  const preview = page.locator('[data-case-proof-feature] img');
  await expect(preview).toHaveAttribute('src', '/aureon-digital/cases/dove-global-aem/hero.webp');
  await preview.scrollIntoViewIfNeeded();
  await expect(preview).toHaveJSProperty('naturalWidth', cases[0].heroImage.width);

  await page.goto('/aureon-digital/cases');
  const card = page.locator('[data-case-card]').filter({ hasText: 'Dove' }).locator('img');
  await expect(card).toHaveAttribute('src', '/aureon-digital/cases/dove-global-aem/hero.webp');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveJSProperty('naturalWidth', cases[0].heroImage.width);
});

test('Pages workflow tests subpath media after building its dist', async () => {
  const workflow = await readFile(resolve(process.cwd(), '.github', 'workflows', 'pages.yml'), 'utf8');
  const build = workflow.indexOf('- name: Build for GitHub Pages');
  const pagesTest = workflow.indexOf('- name: Test GitHub Pages subpath');

  expect(build).toBeGreaterThan(-1);
  expect(pagesTest).toBeGreaterThan(build);
  expect(workflow.indexOf('npx playwright test tests/smoke.spec.ts tests/blog.spec.ts -g "Pages subpath" --project=chromium-desktop --workers=1')).toBeGreaterThan(pagesTest);
});

test('real case metadata is indexable and uses local social media', async ({ page }) => {
  const meta = resolvePageMeta('/cases/dove-global-aem');

  expect(meta.title).toContain('Dove');
  expect(meta.description).toContain('AEM');
  expect(meta.canonical).toBe('https://aureondigital.co/cases/dove-global-aem');
  expect(meta.robots).toBe('index,follow');
  expect(meta.image).toBe('https://aureondigital.co/cases/dove-global-aem/hero.webp');
  expect(meta.imageAlt).toBe('Página inicial do projeto Dove');

  await page.goto('/cases/dove-global-aem');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', meta.image);
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', meta.imageAlt);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', meta.image);
  await expect(page.locator('meta[name="twitter:image:alt"]')).toHaveAttribute('content', meta.imageAlt);
});

test('localizes case social image alt text', () => {
  expect(resolvePageMeta('/cases/dove-global-aem').imageAlt).toBe('Página inicial do projeto Dove');
  expect(resolvePageMeta('/en/cases/dove-global-aem').imageAlt).toBe('Dove project homepage');
});

test('every real case resolves unique indexable metadata', () => {
  const metadata = cases.map(({ id }) => resolvePageMeta(`/cases/${id.toUpperCase()}`));

  expect(new Set(metadata.map(({ title }) => title)).size).toBe(14);
  for (const [index, meta] of metadata.entries()) {
    expect(meta.robots).toBe('index,follow');
    expect(meta.canonical).toBe(`https://aureondigital.co/cases/${cases[index].id}`);
  }
});

for (const item of cases) {
  test(`renders real case ${item.id}`, async ({ page }) => {
    await page.goto(`/cases/${item.id}`);

    await expect(page.getByText(item.client, { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(caseText(item.title, 'pt'));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://aureondigital.co/cases/${item.id}`,
    );
  });
}

test('uppercase real case route renders the canonical Dove case', async ({ page }) => {
  await page.goto('/cases/DOVE-GLOBAL-AEM');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('beleza real');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://aureondigital.co/cases/dove-global-aem',
  );
});

test('build emits a static cases index for direct Hostinger requests', async () => {
  const html = await readFile(resolve(process.cwd(), 'dist', 'cases', 'index.html'), 'utf8');
  const meta = resolvePageMeta('/cases');

  expect(html).toContain('<html lang="pt-BR">');
  expect(html).toContain(`<title>${meta.title}</title>`);
  expect(html).toContain(`<meta name="description" content="${meta.description}"`);
  expect(html).toContain(`<link rel="canonical" href="${meta.canonical}"`);
  expect(html).toContain('/assets/');
});

test('build emits static Portuguese social metadata for every real case', async () => {
  const rootHtml = await readFile(resolve(process.cwd(), 'dist', 'index.html'), 'utf8');
  const rootAssets = [...rootHtml.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map(([, asset]) => asset);

  expect(rootAssets).toHaveLength(2);
  for (const item of cases) {
    const meta = resolvePageMeta(`/cases/${item.id}`);
    const html = await readFile(resolve(process.cwd(), 'dist', 'cases', item.id, 'index.html'), 'utf8');

    expect(html).toContain('<html lang="pt-BR">');
    expect(html).toContain(`<title>${meta.title}</title>`);
    expect(html).toContain(`<meta name="description" content="${meta.description}"`);
    expect(html).toContain(`<meta name="robots" content="${meta.robots}"`);
    expect(html).toContain(`<link rel="canonical" href="${meta.canonical}"`);
    expect(html).toContain(`<meta property="og:title" content="${meta.title}"`);
    expect(html).toContain(`<meta property="og:description" content="${meta.description}"`);
    expect(html).toContain(`<meta property="og:type" content="${meta.type}"`);
    expect(html).toContain(`<meta property="og:url" content="${meta.canonical}"`);
    expect(html).toContain(`<meta property="og:locale" content="${meta.locale}"`);
    expect(html).toContain(`<meta property="og:image" content="${meta.image}"`);
    expect(html).toContain(`<meta property="og:image:alt" content="${meta.imageAlt}"`);
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image"');
    expect(html).toContain(`<meta name="twitter:title" content="${meta.title}"`);
    expect(html).toContain(`<meta name="twitter:description" content="${meta.description}"`);
    expect(html).toContain(`<meta name="twitter:image" content="${meta.image}"`);
    expect(html).toContain(`<meta name="twitter:image:alt" content="${meta.imageAlt}"`);
    for (const asset of rootAssets) expect(html).toContain(asset);
  }
});

test('root build ships default Twitter metadata without JavaScript', async () => {
  const html = await readFile(resolve(process.cwd(), 'dist', 'index.html'), 'utf8');

  expect(html).toContain('<meta name="twitter:card" content="summary_large_image"');
  expect(html).toContain('<meta name="twitter:title" content="AUREON | Web Design, SEO e GEO"');
  expect(html).toContain('<meta name="twitter:description" content="Agência digital de Web Design, SEO e GEO');
  expect(html).toContain('<meta name="twitter:image" content="https://aureondigital.co/og-image.jpg"');
  expect(html).toContain('<meta name="twitter:image:alt" content="AUREON Digital Agency"');
});

test('sitemap case slugs exactly match the portfolio catalog', async () => {
  const sitemap = await readFile(resolve(process.cwd(), 'dist', 'sitemap.xml'), 'utf8');
  const slugs = [...sitemap.matchAll(/<loc>https:\/\/aureondigital\.co\/cases\/([^<]+)<\/loc>/g)]
    .map(([, slug]) => slug);

  expect(slugs).toHaveLength(14);
  expect(slugs).toEqual(cases.map(({ id }) => id));
});

test('homepage consolidates proof around real linked cases', async ({ page }) => {
  await page.goto('/');

  const proof = page.locator('[data-case-proof]');
  await expect(proof).toHaveCount(1);
  await expect(proof.locator('[data-case-proof-feature]')).toHaveAttribute('href', '/cases/dove-global-aem');
  await expect(proof.locator('[data-case-proof-supporting]')).toHaveCount(2);
  await expect(proof.getByRole('link', { name: /MINI Finance Matcher/ })).toHaveAttribute('href', '/cases/mini-finance-matcher-react');
  await expect(proof.getByRole('link', { name: /Arctic Fox Hair Color/ })).toHaveAttribute('href', '/cases/arctic-fox-headless-commerce');
  await expect(proof.locator('dd')).toHaveText(['14', '5', 'Global']);
  await expect(proof.getByText('Trabalho realizado em equipe via agência parceira para a Unilever.', { exact: true })).toBeVisible();
  await expect(page.locator('[data-case-preview]')).toHaveCount(0);
  await expect(page.locator('.hero-metrics')).toHaveCount(0);
  await expect(page.getByText('Carlos M.', { exact: true })).toHaveCount(0);
  await expect(page.getByText('ROI médio', { exact: true })).toHaveCount(0);
  await expect(page.getByText('98%', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Fazemos você/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Iniciar projeto' }).first()).toBeVisible();
});

test('case proof follows the language selector', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'EN', exact: true }).click();

  const proof = page.locator('[data-case-proof]');
  await expect(proof.getByRole('heading', { name: 'Work you can explore.' })).toBeVisible();
  await expect(proof.getByText('Work delivered as part of an agency partner team for Unilever.', { exact: true })).toBeVisible();
  await expect(proof.getByRole('link', { name: /Explore Dove case/ })).toBeVisible();
});

test('case proof gives the featured case cinematic visual priority', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto('/');
  const proof = page.locator('[data-case-proof]');
  await proof.scrollIntoViewIfNeeded();

  const featureBox = await proof.locator('[data-case-proof-feature]').boundingBox();
  const supportingGrid = proof.locator('.case-proof-supporting');
  const columns = await supportingGrid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length);

  expect(featureBox?.height).toBeGreaterThanOrEqual(560);
  expect(columns).toBe(2);
  await expect(proof.locator('[data-case-proof-feature]')).toHaveCSS('overflow', 'hidden');
});

test('mobile case proof stacks without clipping conversion paths', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const proof = page.locator('[data-case-proof]');
  await proof.scrollIntoViewIfNeeded();
  await expect(proof.locator('[data-case-proof-feature]')).toBeVisible();
  await expect(proof.locator('[data-case-proof-supporting]')).toHaveCount(2);
  await expect(proof.getByRole('link', { name: 'Ver todos os cases' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();
  expect(await proof.locator('.case-proof-supporting').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(1);
});

test('about removes unsupported aggregate claims in both languages', async ({ page }) => {
  await page.goto('/about');

  for (const claim of ['40+', '3×', '4–8sem', '100%', 'Projetos entregues', 'Crescimento orgânico médio']) {
    await expect(page.getByText(claim, { exact: true })).toHaveCount(0);
  }

  await page.getByRole('link', { name: 'EN', exact: true }).click();
  for (const claim of ['40+', '3×', '4–8wk', '100%', 'Projects delivered', 'Average organic growth']) {
    await expect(page.getByText(claim, { exact: true })).toHaveCount(0);
  }
});

test('cases index filters by platform and discipline and recovers from empty results', async ({ page }) => {
  await page.goto('/cases');

  await expect(page.locator('[data-case-card]')).toHaveCount(14);
  await page.getByRole('button', { name: 'Shopify', exact: true }).click();
  await expect(page.locator('[data-case-card]')).toHaveCount(3);
  await page.getByRole('button', { name: 'Commerce', exact: true }).click();
  await expect(page.locator('[data-case-card]')).toHaveCount(3);
  await page.getByRole('button', { name: 'React', exact: true }).click();
  await expect(page.getByText('Nenhum projeto combina com esses filtros.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros', exact: true }).click();
  await expect(page.locator('[data-case-card]')).toHaveCount(14);
  const doveCard = page.locator('[data-case-card]').filter({ hasText: 'Dove' });
  await expect(doveCard).toHaveCount(1);
  await expect(doveCard.locator('.case-list-item')).toHaveCSS('opacity', '1');

  const resultCount = page.locator('[aria-live="polite"]');
  await expect(resultCount).toHaveText('14 projetos');
  await page.getByRole('button', { name: 'Headless Commerce', exact: true }).click();
  await expect(page.locator('[data-case-card]')).toHaveCount(1);
  await expect(resultCount).toHaveText('1 projeto');
});

test('AEM case discloses attribution and estimated impact', async ({ page }) => {
  await page.goto('/cases/dove-global-aem');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('beleza real');
  await expect(page.getByText('Trabalho realizado em equipe via agência parceira para a Unilever.', { exact: true })).toBeVisible();
  await expect(page.getByText('Impacto indicativo — estimativas não auditadas', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Visitar website' })).toHaveCount(0);
  await expect(page.locator('.portfolio-case-attribution')).toHaveCSS('color', 'rgb(138, 145, 184)');
  await expect(page.locator('.portfolio-case-impact-grid small').first()).toHaveCSS('color', 'rgb(138, 145, 184)');
});

test('regional brand cases cross-link Degree and Rexona', async ({ page }) => {
  await page.goto('/cases/degree-us-aem');

  await expect(page.getByRole('link', { name: /Rexona Brasil/ })).toHaveAttribute('href', '/cases/rexona-brasil-aem');
});

test('case modules expose project-specific proof', async ({ page }) => {
  await page.goto('/cases/mini-finance-matcher-react');
  await expect(page.locator('[data-case-module="decisionTool"]')).toBeVisible();

  await page.goto('/cases/nuro-club-wordpress');
  await expect(page.locator('[data-case-module="gatedExperience"]')).toBeVisible();
});

test('case detail follows the language selector', async ({ page }) => {
  await page.goto('/cases/arctic-fox-headless-commerce');
  await page.getByRole('link', { name: 'EN', exact: true }).click();

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Headless commerce');
  await expect(page.getByRole('heading', { name: 'What we delivered' })).toBeVisible();
});

test('case detail hides a broken hero image while preserving its frame', async ({ page }) => {
  await page.route('**/cases/dove-global-aem/hero.webp', route => route.abort());
  await page.goto('/cases/dove-global-aem');

  const frame = page.locator('.portfolio-case-hero-image');
  const image = frame.locator('img');
  await frame.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty('hidden', true);
  await expect(image).toHaveCSS('display', 'none');
  await expect(frame).toBeVisible();
  expect((await frame.boundingBox())?.height).toBeGreaterThanOrEqual(240);

  await page.locator('.portfolio-case-next').click();
  await expect(page).toHaveURL(/\/cases\/seda-brasil-aem$/);
  await expect(image).toHaveAttribute('src', '/cases/seda-brasil-aem/hero.webp');
  await expect(image).toHaveJSProperty('hidden', false);
  await expect(image).toHaveCSS('display', 'block');
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty('naturalWidth', cases[1].heroImage.width);
});

test('portfolio case media is stored locally', async ({ page }) => {
  const images = cases.flatMap(({ heroImage, gallery }) => [heroImage, ...gallery]);
  const hashes = new Set<string>();

  expect(images).toHaveLength(28);
  await page.goto('/');

  for (const image of images) {
    expect(image.src).toMatch(/^\/cases\/.+\.webp$/);
    const path = join(process.cwd(), 'public', image.src.slice(1));
    expect(existsSync(path)).toBeTruthy();

    const contents = await readFile(path);
    expect(contents.byteLength).toBeGreaterThan(10_000);
    hashes.add(createHash('sha256').update(contents).digest('hex'));

    const dimensions = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    }, image.src);
    expect(dimensions).toEqual({ width: image.width, height: image.height });
  }

  expect(hashes.size).toBe(28);
});

for (const seoCase of seoCases) {
  test(`sets SEO metadata for ${seoCase.route}`, async ({ page }) => {
    await page.goto(seoCase.route);
    await expect(page).toHaveTitle(seoCase.title);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description?.length).toBeGreaterThanOrEqual(40);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', seoCase.canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', seoCase.canonical);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      seoCase.image ?? 'https://aureondigital.co/og-image.jpg',
    );
  });
}

for (const route of ['/services/', '/Services']) {
  test(`normalizes SEO metadata for ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page).toHaveTitle('Serviços de Web Design, SEO e GEO | AUREON');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://aureondigital.co/services');
  });
}

test('normalizes SEO metadata canonical without leaving the site origin', () => {
  const malicious = resolvePageMeta('//evil.example/path');
  expect(malicious.canonical).toBe('https://aureondigital.co/evil.example/path');
  expect(malicious.robots).toBe('noindex,follow');

  expect(() => resolvePageMeta('//')).not.toThrow();
  expect(new URL(resolvePageMeta('//').canonical).origin).toBe('https://aureondigital.co');
});

test('normalizes trailing slashes for dynamic SEO metadata', () => {
  const post = resolvePageMeta('/blog/site-que-converte/');
  expect(post.type).toBe('article');
  expect(post.robots).toBe('index,follow');
  expect(post.canonical).toBe('https://aureondigital.co/blog/site-que-converte');

  const caseMeta = resolvePageMeta('/cases/techbrasil-seo/');
  expect(caseMeta.robots).toBe('noindex,follow');
  expect(caseMeta.canonical).toBe('https://aureondigital.co/cases/techbrasil-seo');
});

test('normalizes mixed-case blog prefix in SEO metadata', () => {
  const meta = resolvePageMeta('/Blog/site-que-converte');
  expect(meta.title).toBe('Como transformar tráfego em oportunidades qualificadas | AUREON');
  expect(meta.robots).toBe('index,follow');
  expect(meta.type).toBe('article');
  expect(meta.canonical).toBe('https://aureondigital.co/blog/site-que-converte');
});

test('normalizes mixed-case unknown routes in SEO metadata', () => {
  const meta = resolvePageMeta('/Cases/techbrasil-seo');
  expect(meta.title).toBe('Case não encontrado | AUREON');
  expect(meta.robots).toBe('noindex,follow');
  expect(meta.canonical).toBe('https://aureondigital.co/cases/techbrasil-seo');
});

test('keeps SEO metadata idempotent after changing language', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'EN', exact: true }).click();
  await expect(page).toHaveTitle('AUREON | Web Design, SEO and GEO');

  for (const selector of [
    'meta[name="description"]',
    'meta[name="robots"]',
    'meta[property="og:title"]',
    'meta[property="og:description"]',
    'meta[property="og:type"]',
    'meta[property="og:url"]',
    'meta[property="og:site_name"]',
    'meta[property="og:locale"]',
    'meta[property="og:image"]',
    'meta[property="og:image:alt"]',
    'meta[name="twitter:card"]',
    'meta[name="twitter:title"]',
    'meta[name="twitter:description"]',
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:alt"]',
    'link[rel="canonical"]',
  ]) {
    await expect(page.locator(selector)).toHaveCount(1);
  }

  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', 'AUREON | Web Design, SEO and GEO');
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
    'content',
    'A digital agency for businesses that want to be found, earn trust, and convert more through Web Design, SEO, and GEO.',
  );
});

test('keeps fictional case details out of the index', async ({ page }) => {
  expect((await page.goto('/cases/techbrasil-seo'))?.status()).toBe(404);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
});

test('marks unknown routes as noindex', async ({ page }) => {
  for (const [path, lang, locale, title, home, label] of [
    ['/en-missing', 'pt-BR', 'pt_BR', 'Página não encontrada | AUREON', '/', 'Voltar ao início'],
    ['/en/missing-page', 'en', 'en_US', 'Page not found | AUREON', '/en/', 'Back to home'],
  ]) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', locale);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
    await expect(page.locator('main a')).toHaveCount(1);
    await expect(page.getByRole('link', { name: label })).toHaveAttribute('href', home);
  }
});

test('contact form describes the mailto handoff and has accessible labels', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Seu nome')).toBeVisible();
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Seu nome')).toHaveAttribute('autocomplete', 'name');
  await expect(page.getByLabel('E-mail')).toHaveAttribute('autocomplete', 'email');
  await expect(page.getByLabel('Serviço')).toBeVisible();
  await expect(page.getByLabel('Mensagem')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir e-mail' })).toBeVisible();
  await expect(page.getByText('Localização', { exact: true })).toBeVisible();
  await expect(page.getByText('Tempo de resposta', { exact: true })).toBeVisible();
});

test('contact href serializes RFC 6068 spaces and CRLF exactly', () => {
  expect(contactHref('en', 'Project inquiry', 'Line one\nLine two')).toBe(
    'mailto:contact@aureondigital.co?subject=Project%20inquiry&body=Line%20one%0D%0ALine%20two',
  );
});

test('contact href uses the approved localized inboxes', () => {
  expect(contactHref('pt')).toBe('mailto:contato@aureondigital.co');
  expect(contactHref('en')).toBe('mailto:contact@aureondigital.co');
});

test('contact service selection uses the corresponding localized label after a language change', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Serviço').selectOption({ label: 'Estratégia Completa' });
  await page.getByRole('link', { name: 'EN', exact: true }).click();

  const service = page.getByLabel('Service');
  await expect(service).toHaveValue('3');
  await expect(service.locator('option:checked')).toHaveText('Full Strategy');
});

test('Portuguese process chrome contains no English placeholders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Cronograma', { exact: true })).toBeAttached();
  await expect(page.getByText('4–8 semanas', { exact: true })).toBeAttached();
  await expect(page.getByText('Do briefing à publicação, normalmente', { exact: true })).toBeAttached();
  await expect(page.getByText('Timeline', { exact: true })).toHaveCount(0);
});

test('serves favicon', async ({ request }) => {
  const response = await request.get('/favicon.ico');

  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('image');
});

test('Hostinger build includes an Apache error document and static route rewrites', async () => {
  const fallback = await readFile(resolve(process.cwd(), 'dist', '.htaccess'), 'utf8');
  const englishFallback = await readFile(resolve(process.cwd(), 'dist', 'en', '.htaccess'), 'utf8');

  expect(fallback).toContain('RewriteEngine On');
  expect(fallback).toContain('ErrorDocument 404 /404.html');
  expect(englishFallback).toContain('ErrorDocument 404 /en/404.html');
  expect(fallback).toContain('RewriteCond %{REQUEST_FILENAME}/index.html -f');
  expect(fallback).not.toMatch(/RewriteRule[^\n]+\s\/index\.html\s/);
});

test('preview serves canonical static HTML and redirects aliases with the query', async ({ request }) => {
  const services = await request.get('/en/services', { maxRedirects: 0 });
  expect(services.status()).toBe(200);
  expect(await services.text()).toContain('data-prerender-path="/en/services"');

  const alias = await request.get('/en/blog/site-que-converte?source=campaign', { maxRedirects: 0 });
  expect(alias.status()).toBe(301);
  expect(alias.headers().location).toBe('/en/blog/website-conversion-strategy?source=campaign');
  expect((await request.head('/missing-page')).status()).toBe(404);
});

test('mobile menu opens and exposes navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /abrir menu/i }).click();
  const nav = page.locator('nav');
  await expect(nav.getByRole('link', { name: 'Cases' }).last()).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Blog' }).last()).toBeVisible();

  const cta = nav.getByRole('link', { name: /iniciar projeto/i });
  await expect(cta).toBeVisible();
  const ctaBox = await cta.boundingBox();
  expect(ctaBox?.height).toBeGreaterThanOrEqual(44);
});

test('mobile contact fields stack and the hero cue stays hidden', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const cue = page.locator('.hero-scroll-cue');
  await expect(cue).toHaveCount(1);
  await expect(cue).toBeHidden();

  const fields = await page.locator('.contact-identity-fields').evaluate(grid => {
    const name = grid.querySelector('#contact-name')?.getBoundingClientRect();
    const email = grid.querySelector('#contact-email')?.getBoundingClientRect();
    return { nameWidth: name?.width, emailWidth: email?.width, stacked: (email?.top ?? 0) > (name?.bottom ?? 0) };
  });
  expect(fields.nameWidth).toBeGreaterThan(240);
  expect(fields.emailWidth).toBeGreaterThan(240);
  expect(fields.stacked).toBeTruthy();
});

test('hero cue stays hidden below the desktop breakpoint', async ({ page }) => {
  for (const width of [521, 768, 991]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.locator('.hero-scroll-cue')).toBeHidden();
  }
});

test('static media includes the SVG brand, lazy WebP dimensions and a small social image', async ({ page, request }) => {
  const response = await request.get('/og-image.jpg');
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('image/jpeg');
  expect((await response.body()).byteLength).toBeLessThan(100_000);

  await page.goto('/');
  for (const selector of ['nav img', 'footer img']) {
    await expect(page.locator(selector)).toHaveAttribute('src', '/aureon-mark.svg');
  }
  const dimensions = await page.evaluate(async () => {
    const image = new Image();
    image.src = '/og-image.jpg';
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  });
  expect(dimensions).toEqual([1200, 630]);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');

  const detail = await request.get('/cases/dove-global-aem');
  const html = await detail.text();
  for (const image of [cases[0].heroImage, ...cases[0].gallery]) {
    expect(html).toMatch(new RegExp(`<img[^>]*src="${image.src}"[^>]*width="${image.width}"[^>]*height="${image.height}"[^>]*loading="lazy"`));
  }
});

test('mobile case summary and metadata fit the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/cases');

  const heroGrid = page.locator('.case-page-hero-grid');
  await expect(heroGrid).toHaveCount(1);
  expect(await heroGrid.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(1);

  const metrics = page.locator('.case-page-metrics');
  const reachMetric = metrics.getByText('Global + local', { exact: true });
  await expect(metrics).toHaveCSS('display', 'grid');
  expect(await reachMetric.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBeTruthy();
  const metricsBox = await metrics.boundingBox();
  const reachBox = await reachMetric.boundingBox();
  expect((reachBox?.x ?? 390) + (reachBox?.width ?? 0)).toBeLessThanOrEqual(
    (metricsBox?.x ?? 0) + (metricsBox?.width ?? 0) + 1,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();

  await page.goto('/cases/dove-global-aem');
  const metadata = page.locator('.portfolio-case-meta');
  await expect(metadata).toHaveCount(1);
  expect(await metadata.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBeTruthy();
});

for (const slug of [
  'dove-global-aem',
  'mini-finance-matcher-react',
  'avary-drone-shopify',
  'celine-medspas-wordpress',
  'arctic-fox-headless-commerce',
]) {
  test(`mobile real case ${slug} fits the viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/cases/${slug}`);

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();
    await expect(page.locator('.portfolio-case-meta')).toBeVisible();
    await expect(page.locator('.portfolio-case-gallery')).toBeVisible();
    await expect(page.locator('.portfolio-case-impact')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Visitar website' })).toHaveCount(0);
  });
}

test('both locales prerender all starting prices without adding prices to JSON-LD', async ({ request }) => {
  const prices = {
    pt: ['R$ 3.500', 'R$ 6.500', 'R$ 12.000', 'R$ 2.500', 'R$ 2.500/mês', 'R$ 2.500', 'R$ 3.500/mês'],
    en: ['US$ 1,200', 'US$ 2,500', 'US$ 4,000', 'US$ 1,200', 'US$ 1,200/month', 'US$ 1,000', 'US$ 1,500/month'],
  };

  for (const [lang, routes] of [['pt', ['/', '/services', '/faq']], ['en', ['/en/', '/en/services', '/en/faq']]] as const) {
    for (const route of routes) {
      const html = await (await request.get(route)).text();
      if (!route.endsWith('/faq')) {
        for (const price of prices[lang]) expect(html).toContain(price);
        expect(html).toContain(lang === 'pt' ? 'Valores a partir de. O orçamento final depende do escopo.' : 'Starting prices. Final quote depends on scope.');
        expect(html).toContain(lang === 'pt' ? 'Falar pelo WhatsApp' : 'Talk on WhatsApp');
      }
      const jsonLd = html.match(/<script id="page-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '';
      expect(jsonLd).not.toMatch(/R\$|US\$|"price"/);
    }
  }
});

test('service prices fit a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ['/', '/services', '/en/', '/en/services']) {
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();
  }
});

for (const width of [390, 768, 991, 992]) {
  test(`top navigation controls fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');

    if (width < 992) {
      await expect(page.getByRole('button', { name: /abrir menu/i })).toBeVisible();
      await expect(page.locator('.nav-cta')).toBeHidden();
    } else {
      await expect(page.getByRole('button', { name: /abrir menu/i })).toBeHidden();
      await expect(page.locator('.nav-cta')).toBeVisible();
    }

    const offscreen = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth;
      const topBar = document.querySelector('nav > div:first-child > div');
      if (!topBar) return ['top bar not found'];

      return [...topBar.querySelectorAll('a, button')]
        .map((el) => {
          const rect = el.getBoundingClientRect();
          return {
            text: (el.textContent || el.getAttribute('aria-label') || '').trim(),
            left: rect.left,
            right: rect.right,
            width: rect.width,
          };
        })
        .filter((item) => item.width > 0 && (item.left < -1 || item.right > viewportWidth + 1))
        .map((item) => `${item.text}: ${Math.round(item.left)}-${Math.round(item.right)} / ${viewportWidth}`);
    });

    expect(offscreen).toEqual([]);
  });
}
