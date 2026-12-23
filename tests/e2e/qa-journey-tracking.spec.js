import { createJourneyTracking } from '../../src/data/journey-tracking.js';
import { catalog, expect, test } from './helpers.js';

const line = catalog.lines.find((entry) => entry.number === '13A');
const outbound = line.journeys.find((journey) => journey.destination === 'San Giljan');
const inbound = line.journeys.find((journey) => journey.destination === 'Valletta');
const stopOf = (journey, index) => catalog.stops.find((stop) => stop.id === journey.stopIds[index]);
const routeLink = (journey, number = '13A') => `/?linha=${number}&sentido=${journey.id}`;

function coordinatesAt(journey, progress) {
  const { segments } = createJourneyTracking(journey, catalog.stops);
  const segment = segments.find((candidate) => candidate.offset + candidate.length >= progress);
  const ratio = (progress - segment.offset) / segment.length;
  return segment.start.map((value, dimension) => value + (segment.end[dimension] - value) * ratio);
}

async function mockGPS(page) {
  await page.addInitScript(() => {
    let update, fail;
    let current;
    navigator.geolocation.watchPosition = (success, error) => {
      update = success;
      fail = error;
      return 1;
    };
    navigator.geolocation.clearWatch = () => {};
    navigator.geolocation.getCurrentPosition = (success, error) => current ? success(current) : error({ code: 1 });
    window.qaGPSFix = ({ coordinates, accuracy }) => {
      current = { coords: { longitude: coordinates[0], latitude: coordinates[1], accuracy }, timestamp: Date.now() };
      update(current);
    };
    window.qaGPSFail = (code) => fail({ code });
  });
  await page.clock.install();
}

async function fix(page, coordinates, accuracy = 8) {
  await page.clock.fastForward(4000);
  await page.evaluate((position) => window.qaGPSFix(position), { coordinates, accuracy });
}

async function prepare(page, journey, number = '13A') {
  await page.goto(routeLink(journey, number));
  await page.getByRole('button', { name: 'Acompanhar rota' }).click();
  await expect(page.getByRole('button', { name: 'Iniciar viagem' })).toBeVisible();
}

test('geolocalização autorizada inicia automaticamente; centralizar e atualizar proximidade são ações distintas', async ({ context, page }) => {
  const firstPosition = stopOf(outbound, 0).coordinates;
  const [longitude, latitude] = firstPosition;
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ longitude, latitude, accuracy: 10 });
  await page.goto(routeLink(outbound));
  await expect(page.getByText('Localização ativa')).toBeVisible();
  await expect(page.locator('.route-map-user-location')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveValue(outbound.id);
  await page.getByRole('button', { name: 'Minha localização — centralizar mapa' }).click();
  await expect(page.getByText('Mapa centralizado na sua localização')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveValue(outbound.id);
  await expect(page.getByRole('region', { name: 'Paradas perto de mim' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Paradas perto de mim', exact: true }).click();
  const results = page.getByRole('list', { name: 'Resultados de proximidade' }).getByRole('button');
  await expect(results).toHaveCount(8);
  const initial = await results.allTextContents();
  const [newLongitude, newLatitude] = stopOf(outbound, 17).coordinates;
  await context.setGeolocation({ longitude: newLongitude, latitude: newLatitude, accuracy: 10 });
  await expect(results).toHaveText(initial);
  await page.getByRole('button', { name: 'Atualizar' }).click();
  await expect(results.first()).not.toHaveText(initial[0]);
  await page.getByRole('button', { name: 'Voltar à rota' }).click();
  await expect(page.getByRole('combobox')).toHaveValue(outbound.id);
});

test('sentido inverso com permissão negada mantém navegação e permite embarque explícito manual', async ({ page }) => {
  await mockGPS(page);
  await prepare(page, inbound);
  await page.evaluate(() => window.qaGPSFail(1));
  await expect(page.getByText('Localização desativada').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  await expect(page.getByText('Para Valletta', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await page.getByRole('button', { name: /^1\. San Giljan/ }).click();
  await expect(page.getByRole('heading', { name: 'Ross' })).toBeVisible();
  await expect(page.getByText('Avanço em pausa')).toBeVisible();
  await page.getByRole('button', { name: 'Corrigir progresso' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Corrigir progresso' })).toBeFocused();
  await page.getByRole('button', { name: 'Tentar recuperar GPS' }).click();
  await fix(page, stopOf(inbound, 0).coordinates);
  await expect(page.getByText('Localização ativa')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ross' })).toBeVisible();
});

test('preparação não presume embarque; ruído não avança e terminal encerra na rota correta', async ({ page }) => {
  await mockGPS(page);
  await prepare(page, outbound);
  await fix(page, stopOf(outbound, 0).coordinates);
  await fix(page, stopOf(outbound, 1).coordinates);
  await expect(page.getByRole('button', { name: 'Iniciar viagem' })).toBeVisible();
  await expect(page.getByText('Próxima parada', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Alterar' }).click();
  await page.getByRole('button', { name: /^1\. Valletta A13/ }).click();
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await fix(page, stopOf(outbound, 10).coordinates, 120);
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeVisible();
  await expect(page.getByText('Avanço em pausa')).toBeVisible();
  await page.getByRole('button', { name: 'Corrigir progresso' }).click();
  await page.getByRole('button', { name: /^21\. Olivier/ }).click();
  await expect(page.getByRole('heading', { name: 'San Giljan' })).toBeVisible();
  await fix(page, stopOf(outbound, 21).coordinates);
  await fix(page, stopOf(outbound, 21).coordinates);
  await expect(page.getByRole('button', { name: 'Encerrar acompanhamento' })).toBeVisible();
  await page.getByRole('button', { name: 'Encerrar acompanhamento' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Encerrar viagem' }).click();
  await expect(page.getByRole('combobox')).toHaveValue(outbound.id);
  await expect(page.getByRole('button', { name: 'Voltar à viagem · 13A' })).toHaveCount(0);
});

test('parada sem coordenadas e rota sem traçado permanecem acompanháveis por referência manual', async ({ page }) => {
  await mockGPS(page);
  const incomplete = catalog.lines.find((entry) => entry.number === '47').journeys.find((journey) => journey.id === '47-1-0');
  await prepare(page, incomplete, '47');
  await fix(page, stopOf(incomplete, 0).coordinates);
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible()) await dialog.getByRole('button', { name: /^1\. Qalbiena/ }).click();
  await expect(page.getByRole('heading', { name: 'Raddet' })).toBeVisible();
  await expect(page.getByText('Localização da parada indisponível no mapa')).toBeVisible();
  await expect(page.getByText('Avanço em pausa')).toBeVisible();
  const noShape = catalog.lines.find((entry) => entry.number === '14').journeys.find((journey) => journey.id === '14-0-0');
  await prepare(page, noShape, '14');
  await expect(page.getByText(/Traçado indisponível neste sentido/)).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await page.getByRole('button', { name: /^1\. Pembroke/ }).click();
  await expect(page.getByRole('heading', { name: 'St Andrews' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Corrigir progresso' })).toBeVisible();
});

test('layout mantém cartão de próxima parada, ações e foco acessíveis em retrato e paisagem', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'O cenário percorre todas as dimensões no mesmo navegador.');
  await mockGPS(page);
  await prepare(page, outbound);
  await fix(page, stopOf(outbound, 0).coordinates);
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeFocused();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  await page.evaluate(() => window.qaGPSFail(2));
  for (const [width, height] of [[320, 640], [390, 844], [844, 390], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    const heading = page.getByRole('heading', { name: 'Floriani C' });
    await expect(heading).toBeInViewport();
    const correction = page.getByRole('button', { name: 'Corrigir progresso' });
    await expect(correction).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await correction.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(correction).toBeFocused();
  }
});

test('zoom manual e consulta secundária não interrompem acompanhamento; centralizar retoma o mapa', async ({ page }) => {
  await mockGPS(page);
  await prepare(page, outbound);
  await fix(page, stopOf(outbound, 0).coordinates);
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  const target = page.locator('.route-map-tracking-target');
  await expect(target).toBeVisible();
  await page.getByRole('button', { name: 'Afastar mapa' }).click();
  await page.clock.runFor(1000);
  const before = await target.boundingBox();
  await fix(page, coordinatesAt(outbound, 150));
  await expect(page.getByText('GPS ativo', { exact: true })).toBeVisible();
  const after = await target.boundingBox();
  expect(Math.abs(after.x - before.x)).toBeLessThan(2);
  expect(Math.abs(after.y - before.y)).toBeLessThan(2);
  await page.getByRole('button', { name: 'Minha localização — centralizar mapa' }).click();
  await expect(page.getByText('Mapa centralizado na sua localização')).toBeVisible();
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await page.getByRole('button', { name: 'Consultar rota' }).click();
  await page.getByRole('button', { name: 'Paradas perto de mim', exact: true }).click();
  await page.getByRole('list', { name: 'Resultados de proximidade' }).getByRole('button').first().click();
  await expect(page.getByRole('region', { name: 'Linhas nesta parada' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar à viagem · 13A' }).click();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeVisible();
  await expect(page.getByText('Para San Giljan', { exact: true })).toBeVisible();
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await page.getByRole('button', { name: 'Consultar rota' }).click();
  await page.getByRole('combobox').selectOption(inbound.id);
  await page.getByRole('button', { name: 'Trocar sentido', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Iniciar viagem' })).toBeVisible();
  await expect(page.getByText('Para Valletta', { exact: true })).toBeVisible();
  await expect(page.getByText('Próxima parada', { exact: true })).toHaveCount(0);
});

test('comparação deixa escolher o sentido acompanhado e conserva a consulta ao cancelar', async ({ page }) => {
  await mockGPS(page);
  const first = catalog.lines.find((entry) => entry.number === '13').journeys[0];
  await page.goto(`${routeLink(first, '13')}&comparar=13A&sentidoComparado=${inbound.id}`);
  await page.getByRole('button', { name: 'Acompanhar rota' }).click();
  await page.getByRole('button', { name: '13A · Para Valletta' }).click();
  await expect(page.getByText('Para Valletta', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Iniciar viagem' })).toBeVisible();
  await page.getByRole('button', { name: /Voltar à rota/ }).click();
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13', exact: true })).toHaveValue(first.id);
  await expect(page.getByRole('combobox', { name: 'Sentido da linha 13A', exact: true })).toHaveValue(inbound.id);
});

test('GPS desatualizado ou revogado pausa a viagem sem perder a referência', async ({ page }) => {
  await mockGPS(page);
  await prepare(page, outbound);
  await fix(page, stopOf(outbound, 0).coordinates);
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await page.clock.fastForward(34_000);
  await expect(page.getByText('GPS sem atualização').first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Estado da localização' })).toContainText('Sua posição e a referência da viagem podem estar desatualizadas.');
  await expect(page.getByRole('region', { name: 'Estado da localização' })).not.toContainText('Sua posição pode estar desatualizada.');
  await expect(page.getByText('Avanço em pausa')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeVisible();
  await expect(page.getByText('Última posição', { exact: true })).toBeVisible();
  await page.evaluate(() => window.qaGPSFail(1));
  await expect(page.getByText('Localização desativada').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Corrigir progresso' })).toBeVisible();
  await page.getByRole('button', { name: 'Tentar recuperar GPS' }).click();
  await fix(page, stopOf(outbound, 0).coordinates);
  await expect(page.getByText('GPS ativo', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeVisible();
});
