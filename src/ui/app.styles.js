import styled from 'styled-components';

export const AppFrame = styled.main`
  display: grid;
  height: 100vh;
  height: 100dvh;
  grid-template-rows: minmax(min(44dvh, 23rem), 1fr) minmax(0, auto);
  background: #d9e8e9;

  @media (orientation: landscape) and (min-width: 32rem) and (max-height: 36rem) {
    grid-template-columns: minmax(0, 1fr) minmax(15rem, 37%);
    grid-template-rows: minmax(0, 1fr);
  }
`;

export const MapRegion = styled.section`
  position: relative;
  isolation: isolate;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
`;

export const Title = styled.h1`
  position: absolute;
  z-index: 500;
  top: max(0.75rem, env(safe-area-inset-top));
  left: max(0.75rem, env(safe-area-inset-left));
  margin: 0;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--color-border);
  border-radius: 2rem;
  background: var(--color-surface);
  box-shadow: 0 2px 8px #1531391a;
  font-size: 1rem;
  pointer-events: none;
`;

export const Status = styled.p`
  align-self: stretch;
  margin: 0;
  padding: 1rem;
  background: var(--color-surface);
  color: var(--color-muted);
`;

export const HistoryControls = styled.nav`
  position: absolute;
  z-index: 500;
  bottom: 1.5rem;
  right: max(0.75rem, env(safe-area-inset-right));
  display: flex;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-surface);
  box-shadow: 0 2px 8px #15313926;

  button {
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--color-accent);
    font-size: 1.65rem;
  }

  button + button { border-left: 1px solid var(--color-border); }
  button:disabled { opacity: 0.35; cursor: default; }
  button:focus-visible { outline-offset: -3px; }
`;

export const BaseMapNotice = styled.p`
  position: absolute;
  z-index: 500;
  top: 3.75rem;
  left: 0.75rem;
  max-width: min(17rem, calc(100% - 4.5rem));
  margin: 0;
  pointer-events: none;

  &:not(:empty) {
    padding: 0.5rem 0.65rem;
    border: 1px solid #e6cca2;
    border-radius: 0.65rem;
    background: #fff5e3;
    color: #694412;
    font-size: 0.8rem;
  }
`;

export const LocationControl = styled.div`
  position: absolute;
  z-index: 500;
  bottom: 1.5rem;
  left: max(0.75rem, env(safe-area-inset-left));
  display: grid;
  justify-items: start;
  gap: 0.35rem;
  width: min(18rem, calc(100% - 1.5rem));
  pointer-events: none;

  button, div:not(:empty) {
    border: 1px solid var(--color-border);
    background: var(--color-surface);
    box-shadow: 0 2px 8px #15313926;
    pointer-events: auto;
  }

  button {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border-radius: 50%;
    color: var(--color-accent);
  }

  button span {
    width: 1rem;
    height: 1rem;
    border: 2px solid currentColor;
    border-radius: 50%;
    background: radial-gradient(circle, currentColor 32%, transparent 36%);
  }

  button:disabled { opacity: 0.6; cursor: wait; }

  div:not(:empty) {
    padding: 0.5rem 0.65rem;
    border-radius: 0.65rem;
    color: var(--color-text);
    font-size: 0.8rem;
  }

  div:empty { position: absolute; }
`;
