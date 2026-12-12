import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

function decode(text) {
  const entities = { amp: '&', apos: "'", quot: '"', nbsp: ' ', lt: '<', gt: '>' };
  return text.replace(/&(#x[\da-f]+|#\d+|amp|apos|quot|nbsp|lt|gt);/gi, (match, entity) => {
    if (entity.startsWith('#x')) return String.fromCodePoint(parseInt(entity.slice(2), 16));
    if (entity.startsWith('#')) return String.fromCodePoint(Number(entity.slice(1)));
    return entities[entity] ?? match;
  }).replace(/\s+/g, ' ').trim();
}

export function extractRoute(html, number) {
  const rawMap = html.match(/var mptRouteMap\s*=\s*(\{[^\r\n]*\});/)?.[1];
  if (!rawMap) throw new Error(`Mapa ausente na linha ${number}`);
  const features = JSON.parse(rawMap).geojson?.features ?? [];
  const directions = [...html.matchAll(/<button id=['"]direction-(\d+)['"][^>]*>([^<]+)<\/button>/g)];
  if (!directions.length) throw new Error(`Sentidos ausentes na linha ${number}`);
  const tables = [...html.matchAll(/class="container route-direction-(\d+) day-(\d+)[^"]*"/g)];
  const stopLists = new Map();
  for (const [index, table] of tables.entries()) {
    const section = html.slice(table.index, tables[index + 1]?.index);
    const stops = [...section.matchAll(/class="station-name station-name-indentation">([^<]+)<\/div>/g)]
      .map(([, label]) => {
        const stop = decode(label).match(/^(.+)\s+-\s+(\d+)$/);
        if (!stop) throw new Error(`Parada inesperada na linha ${number}: ${label}`);
        return { code: stop[2], name: stop[1] };
      });
    if (stops.length) {
      const directionLists = stopLists.get(table[1]) ?? new Map();
      directionLists.set(stops.map(({ code }) => code).join(','), stops);
      stopLists.set(table[1], directionLists);
    }
  }
  return {
    number,
    source: `https://www.publictransport.com.mt/route/${encodeURIComponent(number)}/`,
    candidateShapes: features.filter(({ geometry }) => geometry.type === 'LineString')
      .map(({ geometry }) => geometry.coordinates.map(([lon, lat]) => [lon, lat])),
    directions: directions.map(([, id, label]) => {
      const name = decode(label);
      const normalizeLabel = (label) => decode(label).replace(/’/g, "'").replace(/\s*-\s*/g, '-').toLowerCase();
      const matching = features.filter(({ properties }) => normalizeLabel(properties.Name) === normalizeLabel(name));
      const shape = matching.length === 1 ? matching[0] : undefined;
      const variants = stopLists.get(id);
      if (!variants?.size) throw new Error(`Lista de paradas ausente em ${number}: ${name}`);
      return {
        name,
        coordinates: shape?.geometry.type === 'LineString'
          ? shape.geometry.coordinates.map(([lon, lat]) => [lon, lat])
          : null,
        stopSequences: [...variants.values()],
      };
    }),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [output, ...inputs] = process.argv.slice(2);
  if (!output || inputs.length === 0 || inputs.length % 2 !== 0) {
    throw new Error('Uso: node scripts/extract-mpt-route.mjs saida.json linha pagina.html […]');
  }
  const lines = [];
  for (let index = 0; index < inputs.length; index += 2) {
    const [number, file] = inputs.slice(index, index + 2);
    lines.push(extractRoute(await readFile(file, 'utf8'), number));
  }
  await writeFile(output, JSON.stringify({ lines }) + '\n');
}
