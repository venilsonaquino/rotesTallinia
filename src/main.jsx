import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/app.jsx';
import { GlobalStyle } from './ui/global.styles.js';

createRoot(document.getElementById('root')).render(
  <>
    <GlobalStyle />
    <App />
  </>,
);
