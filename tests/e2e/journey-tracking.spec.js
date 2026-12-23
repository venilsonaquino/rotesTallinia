import { createJourneyTracking } from '../../src/data/journey-tracking.js';
import { catalog, expect, test } from './helpers.js';

const route = catalog.lines.find((line) => line.number === '13A').journeys.find((journey) => journey.destination === 'San Giljan');
const model = createJourneyTracking(route, catalog.stops);
const routeLink = '/?linha=13A&sentido=13A-0-0';

function coordinatesAt(progress) {
  const segment = model.segments.find((candidate) => candidate.offset + candidate.length >= progress);
  const ratio = (progress - segment.offset) / segment.length;
  return segment.start.map((value, dimension) => value + (segment.end[dimension] - value) * ratio);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    let update, fail;
    navigator.geolocation.watchPosition = (success, error) => {
      update = success;
      fail = error;
      return 1;
    };
    navigator.geolocation.clearWatch = () => {};
    window.emitTrackingFix = ({ coordinates, accuracy }) => update({
      coords: { longitude: coordinates[0], latitude: coordinates[1], accuracy }, timestamp: Date.now(),
    });
    window.loseTrackingFix = () => fail({ code: 2 });
  });
  await page.clock.install();
});

async function fix(page, coordinates, accuracy = 8) {
  await page.clock.fastForward(4000);
  await page.evaluate((position) => window.emitTrackingFix(position), { coordinates, accuracy });
}

test('posição pessoal fica visível sobre a parada de embarque sem bloquear seu clique', async ({ page }) => {
  await page.goto(routeLink);
  await fix(page, model.occurrences[0].stop.coordinates);
  await page.getByRole('button', { name: 'Acompanhar rota' }).click();
  await expect(page.locator('.route-map-position-pane .route-map-user-location')).toBeVisible();
  await expect(page.locator('.route-map-tracking-pane .route-map-tracking-target')).toBeVisible();
  const tooltips = page.locator('.leaflet-tooltip');
  await expect(tooltips.filter({ hasText: 'Sua localização' })).toBeVisible();
  await expect(tooltips.filter({ hasText: 'Valletta A13' })).toBeVisible();
  await expect.poll(async () => tooltips.evaluateAll((elements) => {
    const position = elements.find((element) => element.textContent === 'Sua localização').getBoundingClientRect();
    const stop = elements.find((element) => element.textContent === 'Valletta A13').getBoundingClientRect();
    return position.right > stop.left && position.left < stop.right &&
      position.bottom > stop.top && position.top < stop.bottom;
  })).toBe(false);
  await page.getByRole('button', { name: 'Parada Valletta A13', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Linhas nesta parada' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar ao embarque · 13A' }).click();
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await expect(page.locator('.route-map-position-pane .route-map-user-location')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeVisible();
});

test('acompanha a direção confirmada, progride pelo GPS e recupera a viagem', async ({ page }) => {
  await page.goto(routeLink);
  await fix(page, model.occurrences[0].stop.coordinates);
  await expect(page.getByText('Localização ativa')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveValue('13A-0-0');
  await page.getByRole('button', { name: 'Acompanhar rota' }).click();
  await expect(page.getByRole('heading', { name: 'Valletta A13' })).toBeVisible();
  await expect(page.getByText('Próxima parada', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Iniciar viagem' }).click();
  await expect(page.getByRole('heading', { name: 'Floriani C' })).toBeFocused();
  for (const distance of [119, 200, 300, 400, 510, 560, 588, 620, 660]) {
    await fix(page, coordinatesAt(distance));
  }
  await expect(page.getByRole('heading', { name: 'Bombi 4' })).toBeVisible();
  await page.evaluate(() => window.loseTrackingFix());
  await expect(page.getByText('Avanço em pausa')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bombi 4' })).toBeVisible();
  await page.getByRole('button', { name: 'Corrigir progresso' }).click();
  await page.getByRole('button', { name: /3\. Bombi 4/ }).click();
  await expect(page.getByRole('heading', { name: 'Pieta' })).toBeVisible();
  await fix(page, coordinatesAt(1150));
  await expect(page.getByRole('heading', { name: 'Pieta' })).toBeVisible();
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await page.getByRole('button', { name: 'Consultar rota' }).click();
  await page.getByRole('combobox').selectOption('13A-1-0');
  await page.getByRole('button', { name: 'Continuar viagem' }).click();
  await page.getByRole('button', { name: 'Voltar à viagem · 13A' }).click();
  await expect(page.getByRole('heading', { name: 'Pieta' })).toBeVisible();
  await page.getByRole('button', { name: 'Encerrar viagem' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Encerrar viagem' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('13A-0-0');
  await expect(page.getByRole('button', { name: 'Voltar à viagem · 13A' })).toHaveCount(0);
});
