import { readFileSync } from 'node:fs';
import { expect, test as base } from '@playwright/test';

export const catalog = JSON.parse(readFileSync(new URL('../../public/data/routes.json', import.meta.url)));
const tile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><path fill="#dcebef" d="M0 0h256v256H0z"/></svg>';

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://tile.openstreetmap.org/**', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: tile }),
    );
    await use(page);
    expect(errors).toEqual([]);
  },
});

export { expect };

export function selector(page) {
  return page.getByRole('button', { name: /Buscar linha ou parada|Linha ou parada|Parada · / }).first();
}

export function sheet(page) {
  return page.getByRole('dialog');
}

export async function openRouteActions(page) {
  const menu = page.getByRole('button', { name: 'Ações da linha' });
  if (await menu.getAttribute('aria-expanded') !== 'true') await menu.click();
}

export async function goToNetwork(page) {
  await page.goto('/');
  await expect(selector(page)).toContainText('Buscar linha ou parada');
}

export async function chooseLine(page, number) {
  await selector(page).click();
  await sheet(page).getByRole('button', { name: number, exact: true }).click();
  await expect(sheet(page)).toBeHidden();
}

export async function tapPoint(page, testInfo, x, y) {
  if (testInfo.project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}
