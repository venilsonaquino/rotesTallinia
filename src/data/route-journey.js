export function defaultJourney(line) {
  return line.journeys.find((journey) => journey.coordinates) ?? line.journeys[0];
}
