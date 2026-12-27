import { catalog, chooseLine, expect, goToNetwork, selector, sheet, tapPoint, test } from './helpers.js';

test('rede permite zoom, seleção por etiqueta e retorno à visão geral', async ({ page }, testInfo) => {
  await goToNetwork(page);
  const badges = page.locator('.route-map-badge');
  await expect(badges.first()).toBeVisible();
  await page.locator('.leaflet-control-zoom-in').click();
  await page.locator('.leaflet-control-zoom-out').click();
  await expect(badges.first()).toBeVisible();
  await expect(page.locator('.leaflet-zoom-anim')).toHaveCount(0);
  const number = await badges.evaluateAll((items) => items.find((item) => {
    const rect = item.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === item;
  })?.textContent);
  expect(number).toBeTruthy();
  const badge = page.getByRole('button', { name: `Selecionar linha ${number}`, exact: true });
  if (testInfo.project.use.hasTouch) await badge.tap();
  else await badge.click();
  await expect(selector(page)).toContainText(number);
  await expect(page.locator('.route-map-network-muted canvas')).toBeVisible();
  await chooseLine(page, 'Todas as linhas');
  await expect(badges.first()).toBeVisible();
});

test('trecho compartilhado abre números clicáveis', async ({ page }, testInfo) => {
  const first = catalog.lines.find((line) => line.id === '13');
  const second = catalog.lines.find((line) => line.id === '13A');
  const sharedRoute = first.journeys[0];
  // Give both services the same trace so the test has a deterministic shared segment.
  await page.route('**/data/routes.json', (route) => route.fulfill({
    json: { ...catalog, lines: [{ ...first, journeys: [sharedRoute] }, {
      ...second, journeys: [{ ...second.journeys[0], coordinates: sharedRoute.coordinates }],
    }] },
  }));
  await goToNetwork(page);
  const canvas = page.locator('.route-map-network canvas');
  await expect(canvas).toBeVisible();
  await expect.poll(() => canvas.evaluate((element) => {
    const { width, height } = element;
    return element.getContext('2d').getImageData(0, 0, width, height).data.some((value, i) => i % 4 === 3 && value > 200);
  })).toBe(true);
  const points = await canvas.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const map = element.closest('.leaflet-container').getBoundingClientRect();
    const { width, height } = element;
    const data = element.getContext('2d').getImageData(0, 0, width, height).data;
    const points = [];
    for (let y = map.top + 85; y < map.bottom - 80; y += 6) {
      for (let x = map.left + 15; x < map.right - 15; x += 6) {
        const px = Math.floor((x - rect.left) * width / rect.width);
        const py = Math.floor((y - rect.top) * height / rect.height);
        if (data[(py * width + px) * 4 + 3] > 170 && !document.elementFromPoint(x, y)?.closest('button,a')) {
          points.push([x, y]);
        }
      }
    }
    return points;
  });
  const options = page.locator('.route-map-line-list button');
  for (const [x, y] of points.slice(0, 6)) {
    await tapPoint(page, testInfo, x, y);
    if (await options.count() > 1) break;
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 350)));
  }
  expect(await options.count()).toBeGreaterThan(1);
  const number = await options.first().textContent();
  await options.first().click();
  await expect(selector(page)).toContainText(number);
});

test('aproximar a rede mostra pontos de parada clicáveis', async ({ page }, testInfo) => {
  await goToNetwork(page);
  const tile = page.locator('.leaflet-tile-loaded').first();
  await expect(tile).toBeVisible();
  const stop = catalog.stops.find((entry) => entry.id === '3013');
  const point = await tile.evaluate((element, [lon, lat]) => {
    const [zoom, tileX, tileY] = new URL(element.src).pathname.slice(1).replace('.png', '').split('/').map(Number);
    const [left, top, width, height] = ['left', 'top', 'width', 'height'].map((property) => element.getBoundingClientRect()[property]);
    const scale = 2 ** zoom;
    const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2;
    return { x: left + (scale * (lon + 180) / 360 - tileX) * width, y: top + (scale * y - tileY) * height };
  }, stop.coordinates);
  const marker = page.getByRole('button', { name: 'Parada Valletta A13', exact: true });
  await page.mouse.move(point.x, point.y);
  for (let step = 0; step < 3 && !await marker.isVisible(); step += 1) {
    await page.mouse.wheel(0, -400);
    await expect.poll(() => page.locator('.leaflet-tile-loaded').evaluateAll((tiles) =>
      Math.max(...tiles.map((element) => Number(new URL(element.src).pathname.split('/')[1]))),
    )).toBeGreaterThanOrEqual(12 + step);
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 300)));
  }
  await expect(marker).toBeVisible();
  const { x, y, width, height } = await marker.boundingBox();
  await tapPoint(page, testInfo, x + width / 2, y + height / 2);
  await expect(page.getByRole('region', { name: 'Linhas nesta parada' })).toBeVisible();
});

test('bottom sheet fecha por botão, fundo e Escape e devolve foco', async ({ page }, testInfo) => {
  await goToNetwork(page);
  const trigger = selector(page);
  await trigger.click();
  await expect(sheet(page)).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Fechar' }).click();
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(sheet(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await tapPoint(page, testInfo, 20, 50);
  await expect(sheet(page)).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('a alça permite fechar o painel por gesto', async ({ page }, testInfo) => {
  await goToNetwork(page);
  await selector(page).click();
  const { x, y, width } = await sheet(page).boundingBox();
  const start = { x: x + width / 2, y: y + 12 };
  if (testInfo.project.use.hasTouch) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...start, y: start.y + 105 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x, start.y + 105, { steps: 4 });
    await page.mouse.up();
  }
  await expect(sheet(page)).toBeHidden();
});

test('busca exata e prefixada, zero resultados, X e Enter', async ({ page }) => {
  await goToNetwork(page);
  await selector(page).click();
  const dialog = sheet(page);
  const search = dialog.getByRole('searchbox');
  const lineOptions = dialog.locator('button[aria-pressed]').filter({ hasText: /^[A-Z]*\d+[A-Z]*$/ });
  await expect(lineOptions).toHaveCount(catalog.lines.length);
  await dialog.getByRole('button', { name: '301', exact: true }).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole('button', { name: 'Fechar' })).toBeInViewport();
  await search.fill('13');
  await expect(lineOptions).toHaveText(['13', 'N13', 'TD13', '13A']);
  await search.fill('td13');
  await expect(lineOptions).toHaveText(['TD13']);
  await search.fill('000000');
  await expect(dialog.getByText('Nenhuma linha encontrada.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Limpar busca' }).click();
  await expect(dialog).toBeVisible();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(lineOptions).toHaveCount(catalog.lines.length);
  await search.fill('13');
  await search.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('combobox')).toHaveValue('13-0-0');
});

test('busca por nome ou código encontra a parada e abre o sentido correto', async ({ page }) => {
  await goToNetwork(page);
  await selector(page).click();
  const dialog = sheet(page);
  await dialog.getByRole('button', { name: 'Paradas', exact: true }).click();
  const search = dialog.getByRole('searchbox');
  await search.fill('Cagħaq');
  await expect(dialog.getByRole('button', { name: /^Caghaq \d+$/ })).toHaveCount(2);
  await search.fill('03013');
  await expect(dialog.getByRole('button', { name: 'Valletta A13 3013' })).toBeVisible();
  await search.press('Enter');
  await expect(page.getByRole('button', { name: 'Parada Valletta A13', exact: true })).toBeVisible();
  const services = page.getByRole('region', { name: 'Linhas nesta parada' });
  await expect(services.getByRole('button')).toHaveCount(3);
  await services.getByRole('button', { name: 'Linha 13A para San Giljan' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('13A-0-0');
});

test('parada sem coordenadas mantém serviços sem criar marcador', async ({ page }) => {
  await goToNetwork(page);
  await selector(page).click();
  const dialog = sheet(page);
  await dialog.getByRole('button', { name: 'Paradas', exact: true }).click();
  await dialog.getByRole('searchbox').fill('9994');
  await dialog.getByRole('button', { name: /Victoria 9994/ }).click();
  await expect(page.getByText('Localização indisponível no mapa.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Linha 301 para Victoria' })).toBeVisible();
  await expect(page.locator('.route-map-stop')).toHaveCount(0);
});

test('tocar no ponto de uma parada mostra todas as linhas e sentidos do catálogo', async ({ page }, testInfo) => {
  await goToNetwork(page);
  await chooseLine(page, '13');
  const marker = page.getByRole('button', { name: 'Parada Valletta A13', exact: true });
  await expect(marker).toBeVisible();
  const { x, y, width, height } = await marker.boundingBox();
  await tapPoint(page, testInfo, x + width / 2, y + height / 2);
  const services = page.getByRole('region', { name: 'Linhas nesta parada' });
  await expect(services.getByRole('button')).toHaveText([
    '13Para Caghaq', '13APara San Giljan', 'N13Para San Giljan',
  ]);
  await services.getByRole('button', { name: 'Linha N13 para San Giljan' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('N13-0-0');
});

test('ordem das paradas muda com o sentido e tocar mantém o trajeto', async ({ page }) => {
  await goToNetwork(page);
  await chooseLine(page, '13');
  const [outbound, inbound] = catalog.lines.find((line) => line.id === '13').journeys;
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  const list = page.getByRole('list', { name: 'Paradas na ordem do trajeto' });
  await expect(list.locator('small')).toHaveText(outbound.stopIds.map((id) => new RegExp(`^${id}( |$)`)));
  const stop = list.getByRole('button').first();
  await stop.click();
  await expect(stop).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.leaflet-popup-content')).toHaveText('Valletta A13');
  await page.getByRole('combobox').selectOption(inbound.id);
  await expect(list.locator('small')).toHaveText(inbound.stopIds.map((id) => new RegExp(`^${id}( |$)`)));
  await expect(page.locator('.leaflet-popup-content')).toHaveCount(0);
  await expect(page.locator('[aria-current=step]')).toHaveCount(0);
});

test('percurso sem traçado mostra aviso e os dados de paradas continuam disponíveis', async ({ page }) => {
  await goToNetwork(page);
  await chooseLine(page, '14');
  await expect(page.getByRole('combobox')).toHaveValue('14-1-0');
  await page.getByRole('combobox').selectOption('14-0-0');
  await expect(page.getByText('Traçado indisponível para este sentido.')).toBeVisible();
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await expect(page.getByRole('list', { name: 'Paradas na ordem do trajeto' }).getByRole('listitem').first()).toBeVisible();
});

test('Xintill abre a variante com traçado da linha 81 e permite voltar ao trajeto', async ({ page }) => {
  await goToNetwork(page);
  await selector(page).click();
  await sheet(page).getByRole('button', { name: 'Paradas', exact: true }).click();
  await sheet(page).getByRole('searchbox').fill('2511');
  await sheet(page).getByRole('button', { name: /Xintill 2511/ }).click();
  await page.getByRole('button', { name: 'Linha 81 para Valletta' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('81-1-1');
  await page.getByText('Paradas do trajeto', { exact: true }).click();
  await page.getByRole('button', { name: 'Parada Xintill', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Ver linha 81' }).click();
  await expect(page.getByRole('combobox')).toHaveValue('81-1-1');
  await expect(page.locator('details[open]')).toBeVisible();
});
