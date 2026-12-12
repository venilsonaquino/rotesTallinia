import { catalog, expect, goToNetwork, test } from './helpers.js';

test('cada linha e sentido do catálogo pode ser selecionado e desenha só paradas mapeadas', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'A varredura do catálogo é executada uma vez.');
  test.setTimeout(120_000);
  const mappedStops = new Set(catalog.stops.filter((stop) => stop.coordinates).map((stop) => stop.id));
  await goToNetwork(page);

  for (const line of catalog.lines) {
    await page.evaluate((number) => {
      document.querySelector('[aria-haspopup=dialog]').click();
      const option = [...document.querySelectorAll('dialog[open] button')]
        .find((button) => button.textContent.trim() === number);
      if (!option) throw new Error(`Linha ausente no seletor: ${number}`);
      option.click();
    }, line.number);
    const directions = page.getByRole('combobox');
    await expect(directions, `Opções da linha ${line.number}`).toBeVisible();
    await expect(directions.locator('option')).toHaveCount(line.journeys.length);
    for (const journey of line.journeys) {
      await directions.evaluate((select, journeyId) => {
        select.value = journeyId;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, journey.id);
      const expected = [...new Set(journey.stopIds)].filter((id) => mappedStops.has(id)).length;
      await expect(page.locator('.route-map-stop'), `Marcadores de ${journey.id}`).toHaveCount(expected);
    }
  }
});
