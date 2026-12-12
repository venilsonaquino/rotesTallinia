import { openRouteActions, chooseLine, expect, goToNetwork, selector, sheet, test } from './helpers.js';

test('voltar e avançar restauram rede, sentido e parada; nova escolha descarta o futuro', async ({ page }) => {
  await goToNetwork(page);
  const back = page.getByRole('button', { name: 'Voltar', exact: true });
  const forward = page.getByRole('button', { name: 'Avançar', exact: true });
  await expect(back).toHaveCount(0);
  await chooseLine(page, '13');
  await page.getByRole('combobox').selectOption('13-1-0');
  await page.getByRole('button', { name: 'Parada Valletta', exact: true }).press('Enter');
  await expect(page.getByRole('region', { name: 'Linhas nesta parada' })).toBeVisible();
  await back.click();
  await expect(page.getByRole('combobox')).toHaveValue('13-1-0');
  await back.click();
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await back.click();
  await expect(selector(page)).toContainText('Buscar linha ou parada');
  await expect(back).toBeDisabled();
  await forward.click();
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await forward.click();
  await forward.click();
  await expect(page.getByRole('region', { name: 'Linhas nesta parada' })).toBeVisible();
  await back.click();
  await chooseLine(page, '301');
  await expect(forward).toBeDisabled();
  await expect(page.getByRole('combobox')).toHaveValue('301-0-0');
});

test('histórico recupera zoom e comparação; fechar a busca não cria etapa', async ({ page }) => {
  await page.goto('/?linha=13&sentido=13-0-0');
  const tileZoom = () => page.locator('.leaflet-tile-loaded').evaluateAll((tiles) =>
    Math.max(...tiles.map((tile) => Number(new URL(tile.src).pathname.split('/')[1]))),
  );
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await expect.poll(tileZoom).toBeGreaterThan(0);
  const initialZoom = await tileZoom();
  await page.getByRole('button', { name: 'Aproximar mapa' }).click();
  await expect.poll(tileZoom).toBeGreaterThan(initialZoom);
  const previousZoom = await tileZoom();
  await selector(page).click();
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  const back = page.getByRole('button', { name: 'Voltar', exact: true });
  await expect(back).toHaveCount(0);
  await openRouteActions(page);
  await page.getByRole('button', { name: 'Comparar linha' }).click();
  await sheet(page).getByRole('button', { name: '13A', exact: true }).click();
  await expect(page.getByRole('combobox')).toHaveCount(2);
  await back.click();
  await expect(page.getByRole('combobox')).toHaveCount(1);
  await expect.poll(tileZoom).toBe(previousZoom);
  await page.getByRole('button', { name: 'Avançar', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13A', exact: true })).toHaveValue('13A-0-0');
});
