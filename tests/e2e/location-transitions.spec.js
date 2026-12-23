import { expect, selector, sheet, test } from './helpers.js';

const routeLink = '/?linha=13&sentido=13-0-0';
const comparisonLink = routeLink + '&comparar=13A&sentidoComparado=13A-1-0';
const nearby = (page) => page.getByRole('region', { name: 'Paradas perto de mim' });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const callbacks = [];
    navigator.geolocation.watchPosition = () => 1;
    navigator.geolocation.clearWatch = () => {};
    navigator.geolocation.getCurrentPosition = (success) => callbacks.push(success);
    window.resolveTestLocation = () => {
      callbacks.shift()({ coords: { latitude: 35.8944095, longitude: 14.5086423, accuracy: 10 } });
    };
    window.testLocationRequestCount = () => callbacks.length;
  });
});

async function requestLocation(page) {
  const button = page.getByRole('button', { name: 'Paradas perto de mim', exact: true });
  await button.click();
  await expect(button).toBeDisabled();
}

async function resolveLocation(page) {
  await page.evaluate(() => window.resolveTestLocation());
}

test('resposta tardia preserva parada do trajeto e o sentido selecionado', async ({ page }) => {
  await page.goto(routeLink);
  await requestLocation(page);
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await page.getByRole('list', { name: 'Paradas na ordem do trajeto' }).getByRole('button').first().click();
  await expect(page.locator('.leaflet-popup-content')).toHaveText('Valletta A13');
  await resolveLocation(page);
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await expect(page.locator('.leaflet-popup-content')).toHaveText('Valletta A13');
  await expect(nearby(page)).toHaveCount(0);
});

test('remover a comparação invalida o pedido pendente e mantém a primeira linha', async ({ page }) => {
  await page.goto(comparisonLink);
  await requestLocation(page);
  await page.getByRole('button', { name: 'Remover comparação', exact: true }).click();
  await resolveLocation(page);
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await expect(nearby(page)).toHaveCount(0);
});

test('volta das paradas próximas para as duas linhas e sentidos originais', async ({ page }) => {
  await page.goto(comparisonLink);
  await requestLocation(page);
  await resolveLocation(page);
  await expect(nearby(page)).toBeVisible();
  await page.getByRole('button', { name: 'Voltar à comparação' }).click();
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13', exact: true })).toHaveValue('13-0-0');
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13A', exact: true })).toHaveValue('13A-1-0');
  await expect(nearby(page)).toHaveCount(0);
});

test('volta à lista próxima da parada ou do serviço usando o mesmo resultado', async ({ page }) => {
  await page.goto('/');
  await requestLocation(page);
  await resolveLocation(page);
  const entries = nearby(page).getByRole('list', { name: 'Resultados de proximidade' }).getByRole('button');
  await expect(entries).toHaveCount(8);
  const previous = await entries.allTextContents();
  await entries.first().click();
  await page.getByRole('button', { name: 'Voltar às paradas perto de mim' }).click();
  await expect(entries).toHaveText(previous);
  await entries.first().click();
  await page.getByRole('button', { name: 'Linha 13A para San Giljan' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('13A-0-0');
  await page.getByRole('button', { name: 'Voltar às paradas perto de mim' }).click();
  await expect(entries).toHaveText(previous);
  expect(await page.evaluate(() => window.testLocationRequestCount())).toBe(0);
});

test('resposta com a busca aberta preserva a consulta e não marca a rede como ativa', async ({ page }) => {
  await page.goto('/');
  await requestLocation(page);
  await selector(page).click();
  await sheet(page).getByRole('searchbox').fill('13');
  await resolveLocation(page);
  const network = sheet(page).getByRole('button', { name: 'Todas as linhas', exact: true });
  await expect(network).toHaveAttribute('aria-pressed', 'false');
  await expect(sheet(page).getByRole('searchbox')).toHaveValue('13');
  await sheet(page).getByRole('button', { name: 'Fechar', exact: true }).click();
  await expect(selector(page)).toContainText('Paradas perto de mim');
  await selector(page).click();
  await network.click();
  await expect(selector(page)).toContainText('Buscar linha ou parada');
  await expect(nearby(page)).toHaveCount(0);
});

test('ponto da localização permanece no mapa ao escolher linha e sentido', async ({ page }) => {
  await page.goto('/');
  await requestLocation(page);
  await resolveLocation(page);
  await expect(nearby(page)).toBeVisible();
  await selector(page).click();
  await sheet(page).getByRole('button', { name: '13', exact: true }).click();
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await expect(page.locator('.route-map-user-location')).toBeVisible();
  await page.getByRole('combobox').selectOption('13-1-0');
  await expect(page.locator('.route-map-user-location')).toBeVisible();
  await expect(nearby(page)).toHaveCount(0);
});
