function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isCoordinate(value) {
  return Array.isArray(value) &&
    value.length === 2 &&
    value.every(Number.isFinite) &&
    Math.abs(value[0]) <= 180 &&
    Math.abs(value[1]) <= 90;
}

function validateCollection(records, label, isValid) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error(`O catálogo precisa conter ${label}.`);
  }

  const ids = new Set();
  for (const record of records) {
    if (!isRecord(record) || !isText(record.id) || ids.has(record.id) || !isValid(record)) {
      throw new Error(`Registro inválido em ${label}.`);
    }
    ids.add(record.id);
  }
  return ids;
}

export function validateRouteCatalog(catalog) {
  if (!isRecord(catalog) || typeof catalog.illustrative !== 'boolean') {
    throw new Error('O formato do catálogo de rotas é inválido.');
  }

  const stopIds = validateCollection(catalog.stops, 'paradas', (stop) =>
    isText(stop.name) && (stop.coordinates === null || isCoordinate(stop.coordinates)),
  );
  const lineNumbers = new Set();

  validateCollection(catalog.lines, 'linhas', (line) => {
    if (!isText(line.number) || lineNumbers.has(line.number)) return false;
    lineNumbers.add(line.number);

    validateCollection(line.journeys, `percursos da linha ${line.number}`, (journey) =>
      isText(journey.destination) &&
      (journey.coordinates === null || (
        Array.isArray(journey.coordinates) &&
        journey.coordinates.length >= 2 &&
        journey.coordinates.every(isCoordinate)
      )) &&
      Array.isArray(journey.stopIds) &&
      journey.stopIds.length > 0 &&
      journey.stopIds.every((id) => stopIds.has(id)),
    );
    return true;
  });

  return catalog;
}

export async function loadRouteCatalog({ signal } = {}) {
  const url = `${import.meta.env.BASE_URL}data/routes.json`;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Erro ao carregar o catálogo (HTTP ${response.status}).`);
  }
  return validateRouteCatalog(await response.json());
}
