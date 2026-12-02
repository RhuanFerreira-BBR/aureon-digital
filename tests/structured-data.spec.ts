import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { contactEmail } from '../src/lib/contact';
import { faqCopy } from '../src/lib/faq';

test.beforeEach(async ({ context }) => {
  await context.route('https://www.googletagmanager.com/**', route => route.abort());
});

function pageGraph(html: string) {
  const script = html.match(/<script id="page-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/);
  expect(script).not.toBeNull();
  const parsed = JSON.parse(script![1]);
  expect(parsed['@context']).toBe('https://schema.org');
  return parsed['@graph'];
}

test('every sitemap entry has the appropriate JSON-LD in the build', async () => {
  const xml = await readFile('dist/sitemap.xml', 'utf8');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url));
  expect(urls).not.toHaveLength(0);

  for (const url of urls) {
    const html = await readFile(join('dist', url.pathname.slice(1), 'index.html'), 'utf8');
    const graph = pageGraph(html);
    const lang = url.pathname.startsWith('/en/') ? 'en' : 'pt';
    const home = lang === 'en' ? '/en/' : '/';
    if (url.pathname === home) {
      expect(graph).toEqual(expect.arrayContaining([
        expect.objectContaining({ '@type': ['Organization', 'ProfessionalService'], name: 'AUREON', email: contactEmail[lang] }),
        expect.objectContaining({ '@type': 'WebSite', publisher: { '@id': 'https://aureondigital.co/#organization' } }),
      ]));
      expect(JSON.stringify(graph)).not.toMatch(/"(address|telephone|aggregateRating|review)"\s*:/);
      continue;
    }

    const trail = graph.find((node: { '@type': string }) => node['@type'] === 'BreadcrumbList').itemListElement;
    expect(trail[0].item).toBe(new URL(home, url.origin).href);
    expect(trail.at(-1).item).toBe(url.href);
    expect(trail.map((item: { position: number }) => item.position)).toEqual(trail.map((_: unknown, index: number) => index + 1));
    if (/\/(?:blog|cases)\/[^/]+$/.test(url.pathname)) {
      expect(trail).toHaveLength(3);
      expect(trail[1].item).toBe(url.href.slice(0, url.href.lastIndexOf('/')));
    }
  }
});

for (const lang of ['pt', 'en'] as const) {
  test(`FAQ JSON-LD matches the collapsible answers in ${lang}`, async ({ page, request }) => {
    const route = lang === 'en' ? '/en/faq' : '/faq';
    const response = await request.get(route);
    const node = pageGraph(await response.text()).find((item: { '@type': string }) => item['@type'] === 'FAQPage');
    const { faqs } = faqCopy[lang];

    expect(node.mainEntity).toEqual(faqs.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })));
    await page.goto(route);
    for (const { q, a } of faqs) {
      await expect(page.locator('main').getByText(q, { exact: true })).toHaveCount(1);
      const answer = page.locator('main').getByText(a, { exact: true });
      await expect(answer).toHaveCount(1);
      await expect(answer).toBeHidden();
    }
    const button = page.getByRole('button', { name: new RegExp(faqs[0].q.replace(/\?$/, '')) });
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText(faqs[0].a, { exact: true })).toBeVisible();
  });
}

test('client navigation replaces the previous page graph', async ({ page }) => {
  await page.goto('/');
  const graph = page.locator('#page-jsonld');
  await expect.poll(() => graph.textContent()).toContain('WebSite');
  await page.getByRole('contentinfo').getByRole('link', { name: 'FAQ' }).click();
  await expect(graph).toHaveCount(1);
  await expect.poll(() => graph.textContent()).toContain('FAQPage');
  expect(await graph.textContent()).not.toContain('ProfessionalService');
});
