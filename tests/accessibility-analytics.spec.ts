import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://www.googletagmanager.com/**', route => route.abort());
});

test('contact clicks reach the data layer', async ({ page }) => {
  await page.goto('/');
  const whatsapp = page.getByRole('link', { name: 'Conversar no WhatsApp' });
  await whatsapp.evaluate(link => link.addEventListener('click', event => event.preventDefault(), { once: true }));
  await whatsapp.click();
  await page.getByRole('button', { name: 'Abrir e-mail' }).click();

  const events = await page.evaluate(() =>
    (window as Window & { dataLayer?: Array<{ event?: string }> }).dataLayer
      ?.filter(item => item.event === 'whatsapp_click' || item.event === 'form_submit_click')
      .map(item => item.event),
  );
  expect(events).toEqual(['whatsapp_click', 'form_submit_click']);
});

test('keyboard reaches the skip link and closes Services with Escape', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'webkit-mobile', 'iOS WebKit does not tab through links by default');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Pular para o conteúdo' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();

  const services = page.getByRole('button', { name: 'Serviços', exact: true });
  await services.focus();
  await page.keyboard.press('Enter');
  await expect(services).toHaveAttribute('aria-expanded', 'true');
  await expect(services).toHaveAttribute('aria-haspopup', 'true');
  await page.keyboard.press('Escape');
  await expect(services).toHaveAttribute('aria-expanded', 'false');
  await expect(services).toBeFocused();
});

test('reduced motion hides decorative pointer effects', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const selector of ['.cursor-glow', '.progress-bar']) {
    const element = page.locator(selector);
    await expect(element).toHaveAttribute('aria-hidden', 'true');
    await expect(element).toBeHidden();
  }
});
