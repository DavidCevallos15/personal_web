import { expect, test, type Page } from '@playwright/test';

/** Errores de consola propios (se ignoran recursos externos bloqueados en el test). */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text());
  });
  return errors;
}

test.beforeEach(async ({ page }, info) => {
  // Sin GPU (CI) el 3D ocupa el hilo principal: solo se enciende en los tests de Negra; el resto usa la imagen fija
  if (!info.title.includes('Negra')) await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) { return type === 'webgl2' ? null : Reflect.apply(original, this, [type, ...rest]); } as typeof original;
  });
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
});

test('carga sin errores y el hero presenta a David', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'David Cevallos' })).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Trabajemos' })).toBeInViewport();
  await expect(page.locator('#hero').getByTestId('cat').locator('img')).toBeAttached();
  expect(errors).toEqual([]);
});

test('el portón recibe con el retrato, se abre solo y deja la página libre', async ({ page }) => {
  await page.goto('/');
  const gate = page.getByTestId('gate');
  await expect(gate.locator('img').first()).toBeVisible();
  await expect(gate).toHaveCount(0, { timeout: 30_000 });
  await page.reload();
  await expect(gate).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(gate).toHaveCount(0, { timeout: 30_000 });
});

test('el nav enlaza secciones que existen', async ({ page }) => {
  await page.goto('/');
  for (const id of ['works', 'manabit', 'about', 'contact']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
    await expect(page.locator(`header a[href="#${id}"]`)).toBeVisible({ visible: test.info().project.name === 'desktop' });
  }
});

test('sin scroll horizontal ni titulares cortados', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const { overflow, cut } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    cut: [...document.querySelectorAll('.titular, .tejido')].filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1).map((el) => el.textContent),
  }));
  expect(overflow).toBeLessThanOrEqual(1);
  expect(cut).toEqual([]);
});

test('certificados y galería cargan solo al abrirlos y Esc los cierra', async ({ page }) => {
  const gallery: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/media/gallery/')) gallery.push(r.url()); });
  await page.goto('/#about');
  await page.waitForTimeout(500);
  expect(gallery).toEqual([]);
  const open = page.getByRole('button', { name: 'Galería de arte con IA' });
  await open.click();
  await expect(page.getByRole('dialog', { name: 'Arte con IA' })).toBeVisible();
  await expect.poll(() => gallery.length).toBeGreaterThan(0);
  expect(gallery.every((u) => u.endsWith('-thumb.webp'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('el formulario valida antes de enviar', async ({ page }) => {
  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Enviar mensaje' }).click();
  expect(await page.locator('#name').evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
  await expect(page.getByText('Mensaje enviado')).toHaveCount(0);
});

test.describe('movimiento reducido', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('la frase y los casos se leen sin secciones fijadas', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main .sticky.h-svh')).toHaveCount(0);
    await expect(page.locator('section[aria-label="Mi frase"] .tejido').last()).toHaveCSS('opacity', '1');
  });
});

test('easter egg: escribir LOG abre el archivo literario', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile');
  await page.goto('/');
  await page.keyboard.type('log');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});
