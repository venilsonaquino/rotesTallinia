import { openRouteActions, catalog, chooseLine, expect, goToNetwork, selector, sheet, tapPoint, test } from './helpers.js';

const locationButton = (page) => page.getByRole('button', { name: 'Paradas perto de mim', exact: true });
const nearbyPanel = (page) => page.getByRole('region', { name: 'Paradas perto de mim' });
const nearbyEntries = (page) => nearbyPanel(page).getByRole('list', { name: 'Resultados de proximidade' }).getByRole('button');

test('localização ordena distâncias e abre serviços pelo mapa e pela lista', async ({ page, context }, testInfo) => {
  const { coordinates: [longitude, latitude] } = catalog.stops.find((stop) => stop.id === '3013');
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ longitude, latitude, accuracy: 10 });
  await goToNetwork(page);
  await expect(page.getByText('Localização ativa')).toBeVisible();
  await expect(nearbyPanel(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Minha localização — centralizar mapa' }).click();
  await expect(nearbyPanel(page)).toHaveCount(0);
  await locationButton(page).click();
  const nearby = nearbyPanel(page);
  await expect(nearbyEntries(page)).toHaveCount(8);
  const distances = (await nearby.locator('small').allTextContents()).map((value) => parseInt(value, 10));
  expect(distances).toEqual(distances.toSorted((a, b) => a - b));
  await expect(nearbyEntries(page).first()).toContainText('Valletta A13');
  const marker = await page.getByRole('button', { name: /Parada Valletta A13, código 3013/ }).boundingBox();
  await tapPoint(page, testInfo, marker.x + marker.width / 2, marker.y + marker.height / 2);
  await expect(page.getByRole('button', { name: 'Linha 13 para Caghaq' })).toBeVisible();
  await locationButton(page).click();
  await nearbyEntries(page).first().click();
  await expect(page.getByRole('button', { name: 'Linha N13 para San Giljan' })).toBeVisible();
});

for (const [code, message] of [
  [1, 'Permita o acesso à localização'],
  [2, 'Não foi possível determinar sua localização.'],
  [3, 'A localização demorou demais. Tente novamente.'],
]) {
  test(`erro de localização ${code} informa o usuário e permite nova tentativa`, async ({ page }) => {
    await page.addInitScript((errorCode) => {
      navigator.geolocation.getCurrentPosition = (_success, error) => error({ code: errorCode });
      navigator.geolocation.watchPosition = () => 1;
      navigator.geolocation.clearWatch = () => {};
    }, code);
    await goToNetwork(page);
    await locationButton(page).click();
    await expect(page.getByText(message, { exact: false }).first()).toBeVisible();
    await expect(locationButton(page)).toBeEnabled();
    await expect(nearbyPanel(page)).toHaveCount(0);
  });
}

test('posição fora da rede mantém o mapa e explica a ausência de paradas', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 35, longitude: 14.5, accuracy: 10 });
  await goToNetwork(page);
  await locationButton(page).click();
  await expect(page.getByText('Nenhuma parada encontrada em até 1 km.')).toBeVisible();
  await expect(nearbyPanel(page).getByRole('button', { name: 'Buscar linha ou parada' })).toBeVisible();
  await expect(nearbyPanel(page).getByRole('button', { name: 'Atualizar' })).toBeVisible();
});

test('resultado de localização atrasado não substitui uma linha selecionada', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.watchPosition = () => 1;
    navigator.geolocation.clearWatch = () => {};
    navigator.geolocation.getCurrentPosition = (success) => {
      window.completeLocation = () => success({ coords: { latitude: 35.895, longitude: 14.509, accuracy: 10 } });
    };
  });
  await goToNetwork(page);
  await locationButton(page).click();
  await expect(locationButton(page)).toBeDisabled();
  await chooseLine(page, '13');
  await page.evaluate(() => window.completeLocation());
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await expect(nearbyPanel(page)).toHaveCount(0);
  await expect(locationButton(page)).toBeEnabled();
});

test('carregamento do catálogo mantém o estado de espera até liberar o seletor', async ({ page }) => {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  await page.route('**/data/routes.json', async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Carregando rotas…')).toBeVisible();
  await expect(selector(page)).toHaveCount(0);
  release();
  await expect(selector(page)).toContainText('Buscar linha ou parada');
});

for (const [name, response] of [
  ['HTTP 503', { status: 503, body: 'indisponível' }],
  ['JSON inválido', { json: { illustrative: false, stops: [], lines: [] } }],
]) {
  test(`catálogo com ${name} apresenta erro sem habilitar ações sem dados`, async ({ page }) => {
    await page.route('**/data/routes.json', (route) => route.fulfill(response));
    await page.goto('/');
    await expect(page.getByRole('alert')).toHaveText('Não foi possível carregar as rotas.');
    await expect(selector(page)).toHaveCount(0);
    await expect(locationButton(page)).toHaveCount(0);
  });
}

test('falha no mapa-base é identificável na tela sem impedir escolha da linha', async ({ page }) => {
  const tiles = 'https://tile.openstreetmap.org/**';
  const abortTiles = (route) => route.abort();
  await page.route(tiles, abortTiles);
  await goToNetwork(page);
  await chooseLine(page, '13');
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
  await expect(page.getByText(/mapa.base.*(indisponível|carregar)|não foi possível carregar o mapa/i)).toBeVisible();
  await page.unroute(tiles, abortTiles);
  await page.locator('.leaflet-control-zoom-in').click();
  await expect(page.getByText('Mapa-base indisponível', { exact: false })).toHaveCount(0);
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
});

test('viewport compacto permite interação e não cria rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await goToNetwork(page);
  await selector(page).click();
  await expect(sheet(page)).toBeVisible();
  await sheet(page).getByRole('searchbox').fill('13');
  await sheet(page).getByRole('button', { name: '13', exact: true }).click();
  await openRouteActions(page);
  await expect(page.getByRole('button', { name: 'Compartilhar link' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
