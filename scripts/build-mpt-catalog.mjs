import {createReadStream} from 'node:fs';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import parseOsm from 'osm-pbf-parser';
import {extractRoute} from './extract-mpt-route.mjs';
import {validateRouteCatalog} from '../src/data/route-repository.js';

const [pbf, index, pages, output] = process.argv.slice(2);
if (!output) throw new Error('Uso: node scripts/build-mpt-catalog.mjs extrato.pbf linhas.json pasta-html saida.json');
const normalize = (code) => code.trim().replace(/^0+(?=\d)/, '');
const references = new Map();
const reader = createReadStream(pbf);
const parser = parseOsm();

await new Promise((resolve, reject) => {
  reader.once('error', reject);
  parser.once('error', reject);
  parser.once('end', resolve);
  parser.on('data', (elements) => {
    for (const {type, id, lat, lon, tags} of elements) {
      if (type !== 'node' || !tags?.ref ||
          !(tags.highway === 'bus_stop' || (tags.public_transport === 'platform' && tags.bus === 'yes'))) continue;
      for (const reference of tags.ref.split(';')) {
        const code = normalize(reference);
        const matches = references.get(code) ?? new Map();
        matches.set(id, [lon, lat]);
        references.set(code, matches);
      }
    }
  });
  reader.pipe(parser);
});

const stops = new Map();
const lines = [];
const unavailable = [];

function uniquePosition(code) {
  const matches = references.get(normalize(code));
  return matches?.size === 1 ? matches.values().next().value : null;
}

function distance([lonA, latA], [lonB, latB]) {
  return Math.hypot((lonA - lonB) * 90_000, (latA - latB) * 111_000);
}

function matchEndpoints(sequence, shapes) {
  const origin = uniquePosition(sequence[0].code);
  const destination = uniquePosition(sequence.at(-1).code);
  if (!origin || !destination || distance(origin, destination) < 400) return null;
  const ranked = [...new Map(shapes.map((shape) => [JSON.stringify(shape), shape])).values()]
    .map((shape) => {
      const start = distance(origin, shape[0]);
      const end = distance(destination, shape.at(-1));
      return {shape, score: start + end, valid: start < 250 && end < 250};
    }).filter((candidate) => candidate.valid).sort((a, b) => a.score - b.score);
  const [best, alternative] = ranked;
  return best && (!alternative || alternative.score - best.score > 100) ? best.shape : null;
}

for (const number of JSON.parse(await readFile(index, 'utf8'))) {
  try {
    const route = extractRoute(await readFile(join(pages, number + '.html'), 'utf8'), number);
    const journeys = route.directions.flatMap((direction, directionIndex) =>
      direction.stopSequences.map((sequence, variantIndex) => ({
        id: [number, directionIndex, variantIndex].join('-'),
        destination: direction.name.split(/\s*-\s*/).at(-1),
        variant: direction.stopSequences.length > 1 ? variantIndex + 1 : undefined,
        coordinates: direction.coordinates ?? matchEndpoints(sequence, route.candidateShapes),
        stopIds: sequence.map(({code, name}) => {
          const id = normalize(code);
          const matches = references.get(id);
          if (!stops.has(id)) stops.set(id, {
            id, name, coordinates: matches?.size === 1 ? matches.values().next().value : null,
          });
          return id;
        }),
      })),
    );
    lines.push({id: number, number, source: route.source, journeys});
  } catch (error) {
    unavailable.push({number, reason: error.code ?? error.message});
  }
}

const catalog = validateRouteCatalog({illustrative: false, stops: [...stops.values()], lines, unavailable});
await writeFile(output, JSON.stringify(catalog) + '\n');
console.log(JSON.stringify({
  lines: lines.length, journeys: lines.reduce((total, line) => total + line.journeys.length, 0),
  stops: stops.size, mapped: catalog.stops.filter((stop) => stop.coordinates).length, unavailable,
}, null, 2));
