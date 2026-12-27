import { catalog, expect, goToNetwork, selector, sheet, test } from './helpers.js';

const planner = (page) => page.getByRole('region', { name: /Linhas perto do destino|De onde você vai sair|Opções de viagem/ });
const pin = (page, kind) => page.locator(`[data-trip-points~="${kind}"]`);

async function chooseStop(page, name, code) {
  const search = sheet(page).getByRole('searchbox');
  await search.fill(code);
  await sheet(page).getByRole('button', { name: `${name} ${code}`, exact: true }).click();
  await expect(sheet(page)).toBeHidden();
}

async function selectCaghaq(page) {
  await goToNetwork(page);
  await page.getByRole('button', { name: 'Escolher destino', exact: true }).click();
  await chooseStop(page, 'Caghaq', '938');
  await expect(pin(page, 'destination')).toBeInViewport();
}

test('destino filtra linhas por raio e destaca o sentido mantendo B', async ({ page }) => {
  await goToNetwork(page);
  await selector(page).click();
  await sheet(page).getByRole('button', { name: 'Destino', exact: true }).click();
  await sheet(page).getByRole('searchbox').fill('Cagħaq');
  await expect(sheet(page).getByRole('button', { name: /^Caghaq \d+$/ })).toHaveCount(2);
  await chooseStop(page, 'Caghaq', '938');
  await expect(planner(page).getByRole('list')).toHaveCount(0);
  await planner(page).getByRole('button', { name: 'Explorar linhas perto do destino' }).click();
  const list = planner(page).getByRole('list', { name: 'Linhas perto do destino' });
  const radius = planner(page).getByRole('group', { name: 'Raio de busca' });
  await expect(radius.getByRole('button', { name: '500 m' })).toHaveAttribute('aria-pressed', 'true');
  const count = await list.getByRole('button').count();
  await radius.getByRole('button', { name: '800 m' }).click();
  expect(await list.getByRole('button').count()).toBeGreaterThanOrEqual(count);
  const direction = list.getByRole('button', { name: /^13 Para Caghaq/ }).first();
  await direction.click();
  await expect(direction).toHaveAttribute('aria-pressed', 'true');
  await expect(pin(page, 'destination')).toBeInViewport();
  await page.goBack();
  await expect(direction).toHaveAttribute('aria-pressed', 'false');
  await page.goForward();
  await expect(direction).toHaveAttribute('aria-pressed', 'true');
});

test('trajeto direto usa as paradas e o sentido oficiais', async ({ page }) => {
  await selectCaghaq(page);
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await chooseStop(page, 'Valletta A13', '3013');
  const direct = planner(page).getByRole('region', { name: 'Diretas' });
  await expect(direct.getByRole('button', { name: /^13 Para Caghaq/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(direct).toContainText('Embarque em Valletta A13 · 3013 na linha 13 para Caghaq.');
  await expect(direct).toContainText('Desembarque em Caghaq · 938.');
  await expect(pin(page, 'boarding')).toBeInViewport();
  await expect(pin(page, 'arrival')).toBeInViewport();
  await expect(pin(page, 'transfer')).toHaveCount(0);
});

test('trajeto real com troca usa um único código de parada e permite remover A', async ({ page }) => {
  await selectCaghaq(page);
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await chooseStop(page, 'Xintill', '2511');
  const transfers = planner(page).getByRole('region', { name: 'Com 1 troca' });
  await expect(transfers.getByRole('button', { name: /206.*X300.*Universita 1/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(transfers).toContainText('Embarque em Xintill · 2511 na linha 206 para Mater Dei.');
  await expect(transfers).toContainText('Troque em Universita 1 · 1187 para a linha X300 sentido Cirkewwa.');
  await expect(transfers).toContainText('Desembarque em Caghaq · 938.');
  await expect(pin(page, 'transfer')).toBeInViewport();
  await expect.poll(() => page.locator('.leaflet-overlay-pane canvas').evaluate((canvas) => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let first = false;
    let second = false;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] < 200) continue;
      const [red, green, blue] = [pixels[index], pixels[index + 1], pixels[index + 2]];
      first ||= red < 5 && green > 115 && blue > 110 && blue < 125;
      second ||= red > 115 && red < 125 && green < 65 && blue > 160;
      if (first && second) return true;
    }
    return false;
  })).toBe(true);
  await planner(page).getByRole('button', { name: 'Alterar partida: Xintill' }).click();
  await sheet(page).getByRole('button', { name: 'Remover partida' }).click();
  await expect(planner(page)).toHaveAccessibleName('De onde você vai sair?');
  await expect(pin(page, 'origin')).toHaveCount(0);
  await expect(pin(page, 'destination')).toBeInViewport();
});

test('marcação manual preserva o destino ao cancelar e impede escolher parada sem coordenada', async ({ page }) => {
  await goToNetwork(page);
  await page.getByRole('button', { name: 'Escolher destino', exact: true }).click();
  await sheet(page).getByRole('searchbox').fill('9994');
  await expect(sheet(page).getByRole('button', { name: /Victoria 9994/ })).toBeDisabled();
  await sheet(page).getByRole('button', { name: 'Marcar no mapa' }).click();
  await expect(page.getByRole('heading', { name: 'Marcar destino', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Confirmar destino' }).click();
  await expect(pin(page, 'destination')).toBeInViewport();
  await expect(planner(page).getByRole('button', { name: /Alterar destino: Ponto no mapa/ })).toBeVisible();
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Marcar no mapa' }).click();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(pin(page, 'destination')).toBeInViewport();
  await expect(pin(page, 'origin')).toHaveCount(0);
});

test('GPS usa A e uma resposta tardia respeita a escolha manual mais recente', async ({ page }) => {
  await page.addInitScript(() => {
    let response;
    navigator.geolocation.watchPosition = () => 1;
    navigator.geolocation.clearWatch = () => {};
    navigator.geolocation.getCurrentPosition = (success) => { response = success; };
    window.resolvePlannerLocation = ({ latitude, longitude }) => response({ coords: { latitude, longitude, accuracy: 10 } });
  });
  await selectCaghaq(page);
  const useLocation = () => sheet(page).getByRole('button', { name: 'Usar minha localização', exact: true }).click();
  const pending = page.getByRole('region', { name: 'Calculando trajeto…' });
  await expect(pending).toHaveAttribute('aria-busy', 'true');
  await pending.getByRole('button', { name: 'Definir partida' }).click();
  await chooseStop(page, 'Xintill', '2511');
  const coords = { latitude: 35.8944095, longitude: 14.5086423 };
  await page.evaluate((position) => window.resolvePlannerLocation(position), coords);
  await expect(planner(page).getByRole('button', { name: 'Alterar partida: Xintill' })).toBeVisible();
  await planner(page).getByRole('button', { name: 'Alterar partida: Xintill' }).click();
  await useLocation();
  await expect(planner(page).getByRole('button', { name: 'Alterar partida: Minha localização' })).toBeVisible();
  await expect(pin(page, 'origin')).toBeInViewport();
  await expect(pin(page, 'destination')).toBeInViewport();
});

test('mesma parada em A e B mostra o aviso sem sugerir um circuito', async ({ page }) => {
  await selectCaghaq(page);
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await chooseStop(page, 'Caghaq', '938');
  await expect(planner(page).getByRole('status')).toHaveText('A partida e o destino são a mesma parada.');
});

test('em Gozo, a linha 301 funciona em tela estreita e no modo horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await goToNetwork(page);
  await page.getByRole('button', { name: 'Escolher destino', exact: true }).click();
  await chooseStop(page, 'Vapur', '1735');
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await chooseStop(page, 'Victoria Bay 1', '2515');
  const direct = planner(page).getByRole('region', { name: 'Diretas' });
  await expect(direct.getByRole('button', { name: /^301 Para Vapur/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(direct).toContainText('Desembarque em Vapur · 1735.');
  await expect(pin(page, 'origin')).toBeInViewport();
  await expect(pin(page, 'destination')).toBeInViewport();
  await page.setViewportSize({ width: 667, height: 375 });
  await expect(pin(page, 'origin')).toBeInViewport();
  await expect(pin(page, 'destination')).toBeInViewport();
  await expect(planner(page).getByRole('heading', { name: 'Opções de viagem' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(667);
});

test('permissão de localização negada mantém B e permite definir A manualmente', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_success, error) => error({ code: 1 });
  });
  await selectCaghaq(page);
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Usar minha localização', exact: true }).click();
  await expect(planner(page).getByRole('status')).toContainText('Permita o acesso à localização');
  await expect(pin(page, 'destination')).toBeInViewport();
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await chooseStop(page, 'Xintill', '2511');
  await expect(planner(page).getByRole('region', { name: 'Com 1 troca' })).toBeVisible();
});

test('destino usa o GPS automaticamente e já exibe o embarque e o desembarque', async ({ page }) => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 35.8944095, longitude: 14.5086423, accuracy: 10 });
  await selectCaghaq(page);
  await expect(planner(page).getByRole('button', { name: 'Alterar partida: Minha localização' })).toBeVisible();
  const direct = planner(page).getByRole('region', { name: 'Diretas' });
  await expect(direct).toContainText('Embarque em Valletta A13 · 3013 na linha 13');
  await expect(direct).toContainText('Desembarque em Caghaq · 938.');
  await expect(pin(page, 'boarding')).toBeInViewport();
  await expect(pin(page, 'arrival')).toBeInViewport();
  await page.goBack();
  await expect(selector(page)).toBeVisible();
  await page.goForward();
  await expect(direct).toContainText('Embarque em Valletta A13');
  const alternative = direct.getByRole('button', { name: /^TD13 / });
  await alternative.click();
  await expect(alternative).toHaveAttribute('aria-expanded', 'true');
  await expect(direct).toContainText('Embarque em Valletta A15');
});

test('sem embarque próximo ao GPS não sugere linhas só pelo destino', async ({ page }) => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 36.2, longitude: 14.4, accuracy: 10 });
  await selectCaghaq(page);
  await expect(planner(page).getByRole('status')).toContainText('Nenhuma opção direta');
  await expect(planner(page).getByRole('list')).toHaveCount(0);
  await expect(pin(page, 'boarding')).toHaveCount(0);
  await expect(pin(page, 'origin')).toBeInViewport();
  await expect(pin(page, 'destination')).toBeInViewport();
});

test('mantém a alternativa escolhida ao consultar o mapa, fechar e retomar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 35.8944095, longitude: 14.5086423, accuracy: 10 });
  await selectCaghaq(page);
  const panel = page.locator('[data-route-panel]');
  const boarding = planner(page).locator('.boarding').first();
  await expect(boarding).toContainText('3013');
  await expect.poll(() => panel.evaluate((node) => {
    const rect = node.querySelector('.boarding').getBoundingClientRect();
    return rect.bottom - node.getBoundingClientRect().bottom;
  })).toBeLessThanOrEqual(0);
  const alternative = planner(page).getByRole('button', { name: /^TD13 / });
  await alternative.click();
  await planner(page).getByRole('button', { name: 'Ver mapa' }).click();
  await expect(alternative).toBeHidden();
  await planner(page).getByRole('button', { name: 'Ver etapas' }).click();
  await planner(page).getByRole('button', { name: 'Fechar planejamento' }).click();
  await page.getByRole('button', { name: 'Retomar trajeto para Caghaq' }).click();
  await expect(alternative).toHaveAttribute('aria-expanded', 'true');
  await panel.evaluate((node) => { node.style.fontSize = '200%'; });
  await expect.poll(() => panel.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
});

test('planejar e preparar uma troca exige confirmação de embarque', async ({ page }) => {
  await selectCaghaq(page);
  await planner(page).getByRole('button', { name: 'Definir partida', exact: true }).click();
  await chooseStop(page, 'Xintill', '2511');
  await planner(page).getByRole('button', { name: /Preparar embarque · 206/ }).click();
  const aboard = page.getByRole('button', { name: 'Já embarquei' });
  await expect(aboard).toBeEnabled();
  await aboard.click();
  await page.getByRole('button', { name: 'Ver mapa', exact: true }).click();
  await page.getByRole('button', { name: /Retomar viagem · 206/ }).click();
  await page.getByRole('button', { name: 'Encerrar viagem', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Continuar viagem' }).click();
  await expect(page.getByRole('button', { name: 'Encerrar viagem', exact: true })).toBeVisible();
});

test('lugar conserva a coordenada de B e permite priorizar o desembarque', async ({ page }) => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 35.8944095, longitude: 14.5086423, accuracy: 10 });
  const [longitude, latitude] = catalog.stops.find((stop) => stop.id === '938').coordinates;
  let requests = 0;
  await page.route('https://photon.komoot.io/**', async (route) => {
    requests++;
    expect(new URL(route.request().url()).searchParams.get('q')).toBe('Centro cultural');
    if (requests === 1) return route.abort();
    await route.fulfill({ json: { features: [
      { geometry: { type: 'Point', coordinates: [0, 0] }, properties: { name: 'Fora de Malta' } },
      { geometry: { type: 'Point', coordinates: [longitude + 0.0001, latitude] }, properties: { name: 'Centro cultural', city: 'Malta' } },
    ] } });
  });
  await goToNetwork(page);
  await page.getByRole('button', { name: 'Escolher destino', exact: true }).click();
  await sheet(page).getByRole('searchbox').fill('Centro cultural');
  expect(requests).toBe(0);
  const search = sheet(page).getByRole('button', { name: 'Buscar lugares e endereços' });
  await search.click();
  await expect(sheet(page)).toContainText('Busca de endereços indisponível');
  await search.click();
  await sheet(page).getByRole('button', { name: /Centro cultural/ }).click();
  await expect(planner(page).getByRole('button', { name: 'Alterar destino: Centro cultural' })).toBeVisible();
  await planner(page).getByRole('button', { name: 'Descer mais perto' }).click();
  await expect(planner(page).getByRole('button', { name: 'Restaurar ordem padrão' })).toHaveAttribute('aria-pressed', 'true');
  await expect(pin(page, 'destination')).toBeInViewport();
});
