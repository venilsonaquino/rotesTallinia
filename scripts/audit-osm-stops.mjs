import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import createOsmParser from 'osm-pbf-parser';

const [pbf, catalog] = process.argv.slice(2);
if (!pbf || !catalog) {
  throw new Error('Uso: node scripts/audit-osm-stops.mjs malta.osm.pbf catalogo.json');
}

function normalizeCode(code) {
  return /^\d+$/.test(code) ? code.replace(/^0+(?=\d)/, '') : code;
}

const { lines } = JSON.parse(await readFile(catalog, 'utf8'));
const candidates = new Map();
const parser = createOsmParser();
const input = createReadStream(pbf);

function indexElements(elements) {
  for (const { type, id, lat, lon, tags } of elements) {
    if (type !== 'node' || !tags?.ref) continue;
    if (tags.highway !== 'bus_stop' &&
        !(tags.public_transport === 'platform' && tags.bus === 'yes')) continue;
    for (const reference of tags.ref.split(';')) {
      const code = normalizeCode(reference.trim());
      if (!code) continue;
      const matches = candidates.get(code) ?? new Map();
      matches.set(id, { id, coordinates: [lon, lat], name: tags.name });
      candidates.set(code, matches);
    }
  }
}

await new Promise((resolve, reject) => {
  input.once('error', reject);
  parser.once('error', reject);
  parser.once('end', resolve);
  parser.on('data', indexElements);
  input.pipe(parser);
});

const report = lines.map(({ number, directions }) => {
  const stops = new Map(directions.flatMap(({ stopSequences }) =>
    stopSequences.flat().map((stop) => [normalizeCode(stop.code), stop]),
  ));
  const missing = [];
  const ambiguous = [];
  let matched = 0;
  for (const [code, stop] of stops) {
    const matches = candidates.get(code);
    if (!matches) missing.push(stop);
    else if (matches.size > 1) ambiguous.push({ ...stop, candidates: [...matches.values()] });
    else matched += 1;
  }
  return { number, total: stops.size, matched, missing, ambiguous };
});

console.log(JSON.stringify(report, null, 2));
if (report.some(({ missing, ambiguous }) => missing.length || ambiguous.length)) {
  process.exitCode = 2;
}
