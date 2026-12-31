import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }, info) => {
  // Sin GPU (CI) el 3D ocupa el hilo principal: solo se enciende en los tests de Negra; el resto usa la imagen fija
  if (!info.title.includes('Negra')) await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) { return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...rest]); } as typeof original;
  });
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
});

test('Negra vive solo en el hero y se libera al alejarse', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await expect(page.locator('#hero canvas')).toHaveCount(2, { timeout: 60_000 }); // el nombre, quieto, y ella
  // El nombre plano deja su lugar al de 3D, pero sigue ahí para lectores de pantalla
  await expect(page.getByRole('heading', { level: 1, name: 'David Cevallos' })).toHaveCSS('opacity', '0');
  await page.evaluate(() => document.querySelector('#manabit')?.scrollIntoView({ behavior: 'instant' }));
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('#contact').getByTestId('cat')).toHaveCount(0);
});

test('la lista de proyectos cambia la vista previa con el mouse', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile');
  await page.goto('/');
  await expect(page.getByTestId('gate')).toHaveCount(0, { timeout: 30_000 });
  const row = page.locator('li', { has: page.getByRole('heading', { name: 'Inforario UTM' }) });
  await row.scrollIntoViewIfNeeded();
  await row.hover();
  await expect(page.locator('img[src*="inforario"]').first()).toHaveCSS('opacity', '1');
});

test('Pedir demo deja el mensaje en el contacto; nada enlaza a GitHub desde los proyectos', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#manabit a[href*="github.com"], #works a[href*="github.com"]')).toHaveCount(0);
  const demo = page.getByRole('button', { name: /Pedir demo/ }).first();
  await demo.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#message')).toHaveValue(/plantilla Estudio Axis/);
  await expect(page.locator('#name')).toBeFocused();
});

test('el menú del celular abre, navega y se cierra', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.locator('#mobile-menu').getByRole('link', { name: 'Sobre mí' }).click();
  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Hola, soy David' })).toBeAttached();
  await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector('#about')!.getBoundingClientRect().top)), { timeout: 8000 }).toBeLessThan(120);
});

test('CV disponible y Volver arriba funciona', async ({ page, request }) => {
  test.slow();
  const cv = await request.get('/cv-david-cevallos.pdf');
  expect(cv.headers()['content-type']).toContain('application/pdf');
  // Sin scroll suave: con WebGL por software (CI) la animación no alcanza a terminar
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.getByRole('button', { name: 'Rechazar' }).click();
  await page.getByRole('link', { name: /Volver arriba/ }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 45_000 }).toBeLessThan(10);
});

test('Negra come y suelta el botón al pulsarlo otra vez', async ({ page }) => {
  test.slow();
  await page.goto('/');
  const fish = page.getByRole('button', { name: 'Darle pescadito' });
  await expect(fish).toBeVisible({ timeout: 45_000 });
  await fish.click();
  await expect(fish).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  await fish.click();
  await expect(fish).toHaveAttribute('aria-pressed', 'false', { timeout: 20_000 });
});
