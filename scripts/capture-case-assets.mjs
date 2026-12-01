import { Buffer } from 'node:buffer';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const sites = [
  ['dove-global-aem', 'https://www.dove.com/us/en/home.html'],
  ['seda-brasil-aem', 'https://www.seda.com.br/'],
  ['degree-us-aem', 'https://www.degreedeodorant.com/us/en/home.html'],
  ['rexona-brasil-aem', 'https://www.rexona.com/br/home.html'],
  ['tresemme-us-aem', 'https://www.tresemme.com/us/en/home.html'],
  ['magnum-corporate-aem', 'https://corporate.magnumicecream.com/en/home.html'],
  ['axe-us-aem', 'https://www.axe.com/us/en/home.html'],
  ['mini-finance-matcher-react', 'https://financecalculator.mini.co.uk/tool/'],
  ['avary-drone-shopify', 'https://avarydrone.com/'],
  ['resilient-construction-shopify', 'https://useresilient.com/'],
  ['lowkey-stock-shopify', 'https://lowkeystock.com/'],
  ['celine-medspas-wordpress', 'https://www.celinemedspas.com/'],
  ['nuro-club-wordpress', 'https://nuroclub.com/'],
  ['arctic-fox-headless-commerce', 'https://www.arcticfoxhaircolor.com/en-br'],
];

const consentLabels = ['Accept all', 'Accept All Cookies', 'Aceitar todos', 'Allow all', 'I agree'];

async function acceptConsent(page) {
  for (const label of consentLabels) {
    const button = page.getByRole('button', { name: label, exact: true });
    if (!(await button.count())) continue;

    try {
      await button.first().click({ timeout: 2_000 });
      return;
    } catch {
      // Try the next consent label.
    }
  }
}

async function assertValidPage(page, response) {
  if (!response?.ok()) throw new Error(`HTTP ${response?.status() ?? 'no response'}`);
  if (/Access Denied|Akamai/i.test(await page.locator('body').innerText())) throw new Error('blocked page');
}

async function captureWebp(page, encoder, path) {
  const screenshot = await page.screenshot({ type: 'png' });
  const result = await encoder.evaluate(async (source) => {
    const image = new globalThis.Image();
    image.src = source;
    await image.decode();

    const canvas = globalThis.document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return { data: canvas.toDataURL('image/webp', 0.88), width: canvas.width, height: canvas.height };
  }, `data:image/png;base64,${screenshot.toString('base64')}`);

  if (!result.data.startsWith('data:image/webp;base64,')) throw new Error('Chromium did not encode WebP');
  await writeFile(path, Buffer.from(result.data.split(',')[1], 'base64'));
  return { width: result.width, height: result.height };
}

const dimensionsPath = 'src/lib/case-image-dimensions.json';
const dimensions = JSON.parse(await readFile(dimensionsPath, 'utf8'));
const browser = await chromium.launch();
const failures = [];

try {
  const encoder = await browser.newPage();
  for (const [id, url] of sites) {
    const directory = `public/cases/${id}`;
    const hero = `${directory}/hero.webp`;
    const mobile = `${directory}/mobile.webp`;
    const temporaryHero = `${directory}/hero.tmp.webp`;
    const temporaryMobile = `${directory}/mobile.tmp.webp`;
    let page;

    try {
      await mkdir(directory, { recursive: true });
      page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });

      const desktopResponse = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await assertValidPage(page, desktopResponse);
      await acceptConsent(page);
      await page.getByRole('button', { name: 'Close popup', exact: true }).click({ timeout: 2_000 }).catch(() => undefined);
      await page
        .frameLocator('iframe[title="Sign Up via Text for Offers"]')
        .getByRole('button', { name: 'Dismiss this popup', exact: true })
        .click({ timeout: 2_000 })
        .catch(() => undefined);
      await page.waitForTimeout(2_000);
      const heroDimensions = await captureWebp(page, encoder, temporaryHero);

      await page.setViewportSize({ width: 390, height: 844 });
      const mobileResponse = await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
      await assertValidPage(page, mobileResponse);
      await acceptConsent(page);
      await page.getByRole('button', { name: 'Close popup', exact: true }).click({ timeout: 2_000 }).catch(() => undefined);
      await page
        .frameLocator('iframe[title="Sign Up via Text for Offers"]')
        .getByRole('button', { name: 'Dismiss this popup', exact: true })
        .click({ timeout: 2_000 })
        .catch(() => undefined);
      await page.waitForTimeout(1_500);
      const mobileDimensions = await captureWebp(page, encoder, temporaryMobile);

      await rename(temporaryHero, hero);
      await rename(temporaryMobile, mobile);
      dimensions[id] = { hero: heroDimensions, mobile: mobileDimensions };
    } catch (error) {
      failures.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      if (page) await page.close().catch((error) => failures.push(`${id}: ${error.message}`));
      await Promise.all([rm(temporaryHero, { force: true }), rm(temporaryMobile, { force: true })]).catch((error) =>
        failures.push(`${id}: ${error.message}`),
      );
    }
  }

  await writeFile(dimensionsPath, JSON.stringify(dimensions, null, 2) + '\n');
  if (failures.length) throw new Error(`Case capture failed:\n${failures.join('\n')}`);
} finally {
  await browser.close();
}
