import { createGlobalStyle } from 'styled-components';

export const GlobalStyle = createGlobalStyle`
  :root {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    color-scheme: light dark;
    color: var(--color-text);
    background: var(--color-group);
    --color-text: #141a29;
    --color-muted: #545d70;
    --color-accent: #084fc7;
    --color-fill: #125ad9;
    --color-accent-soft: #e5eeff;
    --color-surface: #fff;
    --color-group: #f2f3f8;
    --color-border: #dce0ea;
    --color-bus: #006961;
    --color-danger: #96243b;
    --color-success: #16614e;
    --color-warning: #744411;
    --color-warning-bg: #fff4de;

    @media (prefers-color-scheme: dark) {
      --color-text: #f6f7ff;
      --color-muted: #b7c1d5;
      --color-accent: #92beff;
      --color-accent-soft: #182e50;
      --color-surface: #1c1c20;
      --color-group: #292a31;
      --color-border: #40414b;
      --color-danger: #ff9aab;
      --color-success: #74dfba;
      --color-warning: #ffda95;
      --color-warning-bg: #392b18;
    }
  }

  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
  button, select { font: inherit; }
  button { cursor: pointer; touch-action: manipulation; }
  button, summary, select { touch-action: manipulation; }
  button:not(.leaflet-marker-icon):not(.route-map-stop):not(.route-map-badge):not([class*="leaflet-"]) {
    overflow-wrap: anywhere;
  }
  button:active:enabled { filter: brightness(0.94); }
  input::placeholder { color: var(--color-muted); opacity: 1; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
  @media (prefers-reduced-transparency: reduce) {
    dialog::backdrop { background: var(--color-group); }
  }
  :focus-visible { outline: 3px solid var(--color-accent); outline-offset: 3px; }
`;
