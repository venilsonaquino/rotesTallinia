import { createGlobalStyle } from 'styled-components';

export const GlobalStyle = createGlobalStyle`
  :root {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    color: #153139;
    background: #e7f2f2;
    color-scheme: light;
    --color-text: #153139;
    --color-muted: #4a6369;
    --color-accent: #006961;
    --color-accent-soft: #e0f3ef;
    --color-surface: #fff;
    --color-border: #d3e2e0;
  }

  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
  button, select { font: inherit; }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid var(--color-accent); outline-offset: 3px; }
`;
