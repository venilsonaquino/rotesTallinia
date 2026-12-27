import styled from 'styled-components';

export const MapSurface = styled.div`
  width: 100%;
  height: 100%;
  min-height: 0;
  z-index: 0;

  &.leaflet-container {
    background: #dcebef;
    font-family: inherit;
  }

  @media (prefers-color-scheme: dark) {
    .leaflet-control-zoom a:hover { background: var(--color-group); }
    .leaflet-control-zoom a.leaflet-disabled { background: var(--color-surface); color: var(--color-muted); }
  }

  .leaflet-tile {
    filter: saturate(0.30) contrast(0.86) brightness(1.09);
  }

  .leaflet-control-attribution {
    padding: 2px 6px;
    border-radius: 0.4rem 0 0 0;
    background: rgb(255 255 255 / 90%);
    color: #43565a;
    font-size: 0.6875rem;
    line-height: 1.3;
  }

  .leaflet-control-attribution a {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 0.12em;
  }

  .leaflet-popup-content-wrapper, .leaflet-popup-tip { background: var(--color-surface); color: var(--color-text); }

  .leaflet-popup-content {
    font-size: 0.875rem;
    font-weight: 600;
  }

  .leaflet-control-zoom {
    overflow: hidden;
    border: 1px solid #d5e0df;
    border-radius: 0.75rem;
    box-shadow: 0 2px 10px #123e4914;
  }

  .leaflet-control-zoom a {
    width: 2.75rem;
    height: 2.75rem;
    line-height: 2.75rem;
    background: var(--color-surface);
    color: var(--color-text);
  }

  .leaflet-control-zoom a:focus-visible {
    outline: 2px solid #007b75;
    outline-offset: -3px;
  }

  .route-map-badge,
  .route-map-stop {
    display: grid;
    width: 100%;
    height: 100%;
    padding: 0;
    place-items: center;
    font: inherit;
    cursor: pointer;
    pointer-events: auto;
  }

  .route-map-badge {
    border: 1px solid #006662;
    border-radius: 0.5rem;
    background: #fff;
    color: #00564f;
    box-shadow: 0 1px 5px #0f373533;
    font-size: 0.75rem;
    font-weight: 700;
  }

  .route-map-network {
    z-index: 350;
    opacity: 0.64;
    pointer-events: none;
  }

  .route-map-network-muted { opacity: 0.38; }
  .route-map-network-planner { opacity: 0.19; }

  .route-map-tracking-pane { z-index: 610; pointer-events: none; }
  .route-map-position-pane { z-index: 620; pointer-events: none; }

  &.trip-map-picking .route-map-marker,
  &.trip-map-picking .route-map-marker button,
  &.trip-map-picking .trip-map-marker {
    visibility: hidden;
    pointer-events: none;
  }

  /* Keep the planned departure visible above the live GPS dot at the same stop. */
  .leaflet-marker-pane:has(.trip-map-marker) { z-index: 630; }

  .trip-map-pin {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    border: 2px solid #fff;
    border-radius: 50%;
    background: #153139;
    color: #fff;
    box-shadow: 0 1px 5px #15313955;
    font-size: 0.9rem;
    font-weight: 750;
  }

  .trip-map-pin-destination { background: #a42d51; }
  .trip-map-pin-origin { background: #245ac4; }
  .trip-map-pin-transfer { background: #7839a6; }

  .route-map-line-list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(2.75rem, 1fr));
    gap: 0.35rem;
    min-width: 9rem;
    max-height: 12rem;
    overflow-y: auto;
    padding: 0.2rem;
  }

  .route-map-line-list button {
    min-height: 2.75rem;
    padding: 0.2rem;
    border: 1px solid var(--color-border);
    border-radius: 0.5rem;
    color: var(--color-accent);
    background: var(--color-accent-soft);
    font-weight: 700;
  }

  .route-map-stop {
    border: 0;
    border-radius: 50%;
    background: transparent;
  }

  .route-map-stop::after {
    box-sizing: border-box;
    width: 0.6875rem;
    height: 0.6875rem;
    border: 2px solid #007b75;
    border-radius: 50%;
    background: #fff;
    content: '';
  }

  .route-map-stop-terminal::after {
    width: 0.9375rem;
    height: 0.9375rem;
    border-width: 3px;
  }

  .route-map-nearby-stop::after {
    width: 1.1rem;
    height: 1.1rem;
    border: 3px solid #fff;
    background: var(--color-accent);
    box-shadow: 0 0 0 2px var(--color-accent);
  }

  .route-map-marker-focused .route-map-stop::after {
    width: 1.15rem;
    height: 1.15rem;
    border: 2px solid #fff;
    background: #007b75;
    box-shadow: 0 0 0 2px #007b75;
  }

  .route-map-badge:focus-visible,
  .route-map-stop:focus-visible {
    outline: 2px solid #17343c;
    outline-offset: 2px;
  }
`;
