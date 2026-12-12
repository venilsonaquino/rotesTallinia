import { openRouteActions, chooseLine, expect, goToNetwork, sheet, test } from './helpers.js';

async function addComparison(page, number) {
  await openRouteActions(page);
  await page.getByRole('button', { name: 'Comparar linha', exact: true }).click();
  await sheet(page).getByRole('button', { name: number, exact: true }).click();
}

test('comparação desenha as duas cores e permite escolher, trocar e remover a segunda linha', async ({ page }) => {
  await goToNetwork(page);
  await chooseLine(page, '13');
  await openRouteActions(page);
  await page.getByRole('button', { name: 'Comparar linha', exact: true }).click();
  await expect(sheet(page).getByRole('button', { name: '13', exact: true })).toHaveCount(0);
  await sheet(page).getByRole('button', { name: '13A', exact: true }).click();
  const first = page.getByRole('combobox', { name: 'Sentido da linha 13', exact: true });
  const second = page.getByRole('combobox', { name: 'Sentido da linha 13A', exact: true });
  await expect(page.locator('.leaflet-overlay-pane canvas')).toBeVisible();
  await expect.poll(() => page.locator('.leaflet-overlay-pane canvas').evaluate((canvas) => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let teal = false;
    let purple = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      teal ||= data[i] === 0 && data[i + 1] === 123 && data[i + 2] === 117;
      purple ||= data[i] === 120 && data[i + 1] === 57 && data[i + 2] === 166;
      if (teal && purple) return true;
    }
    return false;
  })).toBe(true);
  await first.selectOption('13-1-0');
  await expect(second).toHaveValue('13A-0-0');
  await second.selectOption('13A-1-0');
  await expect(first).toHaveValue('13-1-0');
  await page.getByRole('button', { name: /Segunda linha 13A/ }).click();
  await sheet(page).getByRole('button', { name: '301', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 301' })).toHaveValue('301-0-0');
  await page.getByRole('button', { name: 'Remover comparação' }).click();
  await expect(page.getByRole('combobox')).toHaveCount(1);
  await expect(page.getByRole('combobox')).toHaveValue('13-1-0');
});

test('links copiados reabrem uma linha e a comparação nos sentidos escolhidos', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await goToNetwork(page);
  await chooseLine(page, '13');
  await page.getByRole('combobox').selectOption('13-1-0');
  const share = page.getByRole('button', { name: 'Compartilhar link' });
  await openRouteActions(page);
  await share.click();
  await expect(page.getByText('Link copiado.', { exact: true })).toBeVisible();
  const single = await page.evaluate(() => navigator.clipboard.readText());
  expect(Object.fromEntries(new URL(single).searchParams)).toEqual({ linha: '13', sentido: '13-1-0' });
  await page.goto(single);
  await expect(page.getByRole('combobox')).toHaveValue('13-1-0');
  await addComparison(page, '13A');
  await page.getByRole('combobox', { name: 'Sentido da linha 13A' }).selectOption('13A-1-0');
  await openRouteActions(page);
  await share.click();
  await expect(page.getByText('Link copiado.', { exact: true })).toBeVisible();
  const comparison = await page.evaluate(() => navigator.clipboard.readText());
  expect(Object.fromEntries(new URL(comparison).searchParams)).toEqual({
    linha: '13', sentido: '13-1-0', comparar: '13A', sentidoComparado: '13A-1-0',
  });
  await page.goto(comparison);
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13', exact: true })).toHaveValue('13-1-0');
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13A' })).toHaveValue('13A-1-0');
  await page.getByRole('button', { name: 'Remover comparação' }).click();
  await openRouteActions(page);
  await share.click();
  await expect(page.getByText('Link copiado.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(single);
});

test('sem clipboard o link fica selecionado e mudanças de sentido renovam o endereço', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto('/?linha=13&sentido=invalido&comparar=13&token=ignorar#antigo');
  const direction = page.getByRole('combobox');
  await expect(direction).toHaveValue('13-0-0');
  const share = page.getByRole('button', { name: 'Compartilhar link' });
  const field = page.getByRole('textbox', { name: 'Link da seleção' });
  await openRouteActions(page);
  await share.click();
  await expect(field).toBeFocused();
  const first = new URL(await field.inputValue());
  expect([...first.searchParams.keys()]).toEqual(['linha', 'sentido']);
  expect(first.hash).toBe('');
  await expect.poll(() => field.evaluate((input) => input.selectionEnd - input.selectionStart)).toBe(first.href.length);
  await direction.selectOption('13-1-0');
  await expect(field).toHaveCount(0);
  await openRouteActions(page);
  await share.click();
  expect(new URL(await field.inputValue()).searchParams.get('sentido')).toBe('13-1-0');
  await page.goto('/?linha=inexistente&comparar=13');
  await expect(page.getByRole('button', { name: 'Buscar linha ou parada' })).toBeVisible();
  await expect(share).toHaveCount(0);
});

test('comparação mantém mapa e controles visíveis em altura de celular na horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto('/?linha=13&sentido=13-0-0&comparar=13A&sentidoComparado=13A-0-0');
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13A' })).toBeVisible();
  const map = await page.locator('.leaflet-container').boundingBox();
  expect(map.height, 'O mapa precisa de espaço para comparar os dois traçados').toBeGreaterThanOrEqual(100);
  await openRouteActions(page);
  const share = page.getByRole('button', { name: 'Compartilhar link' });
  await share.scrollIntoViewIfNeeded();
  await expect(share).toBeInViewport();
  expect((await page.locator('.leaflet-container').boundingBox()).height).toBe(map.height);
});

test('paradas abertas mantêm o mapa visível e um toque na parada permite restaurar a comparação', async ({ page }) => {
  await page.goto('/?linha=13&sentido=13-0-0');
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await addComparison(page, '13A');
  await expect(page.getByText('Paradas da linha 13', { exact: true })).toBeVisible();
  const map = page.locator('.leaflet-container');
  expect((await map.boundingBox()).height).toBeGreaterThan(200);
  const second = page.getByRole('combobox', { name: 'Sentido da linha 13A' });
  await second.selectOption('13A-1-0');
  await page.getByRole('button', { name: 'Parada Valletta A13', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Voltar à comparação' }).click();
  await expect(second).toHaveValue('13A-1-0');
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13', exact: true })).toHaveValue('13-0-0');
});

test('Todas as linhas permanece disponível na aba Paradas', async ({ page }) => {
  await page.goto('/?linha=13&sentido=13-0-0');
  await page.getByRole('button', { name: 'Linha ou parada 13' }).click();
  await sheet(page).getByRole('button', { name: 'Paradas', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Todas as linhas', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Buscar linha ou parada' })).toBeVisible();
});
