import styled, { keyframes } from 'styled-components';

const SHORT_LANDSCAPE = '(orientation: landscape) and (min-width: 32rem) and (max-height: 21rem)';

const enter = keyframes`
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
`;

export const Sheet = styled.dialog`
  position: fixed;
  inset: auto 0 0;
  width: min(100%, 32rem);
  max-width: 100%;
  max-height: 78dvh;
  margin: auto auto 0;
  padding: 0;
  border: 0;
  border-radius: 1.5rem 1.5rem 0 0;
  @media (min-width: 47.5rem) {
    inset: 0;
    margin: auto;
    border-radius: 1.5rem;
    height: min(45rem, 78dvh);
  }
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 -12px 40px #15313930;
  overflow: hidden;
  transform: translateY(var(--sheet-drag, 0px));

  &[open] { display: flex; flex-direction: column; }
  &::backdrop { background: #14303666; }

  @media (prefers-reduced-motion: no-preference) {
    &[open] { animation: ${enter} 200ms ease-out; }
  }

  @media (max-height: 34rem) {
    max-height: 100dvh;
    overflow-y: auto;
    overscroll-behavior: contain;

    &[open] > * { flex: none; }
  }

  @media ${SHORT_LANDSCAPE} {
    &[open] {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      align-content: start;
      align-items: center;
    }
  }
`;

export const Handle = styled.div`
  flex: none;
  display: grid;
  place-items: center;
  height: 1.75rem;
  cursor: grab;
  touch-action: none;

  &::before {
    content: "";
    width: 2rem;
    height: 0.25rem;
    border-radius: 1rem;
    background: #9db3b5;
  }

  @media (max-height: 34rem) { height: 1rem; }
  @media ${SHORT_LANDSCAPE} { grid-column: 1 / -1; height: 0.75rem; }
`;

export const SheetHeader = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 max(1rem, env(safe-area-inset-right)) 0.5rem max(1rem, env(safe-area-inset-left));

  h2 { margin: 0; font-size: 1.4rem; letter-spacing: -0.025em; }

  @media ${SHORT_LANDSCAPE} {
    grid-column: 1;
    gap: 0.25rem;
    padding: 0 0.4rem 0 0.75rem;
    h2 { font-size: 0.95rem; }
  }
`;

export const CloseButton = styled.button`
  display: grid;
  place-items: center;
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 0.9rem;
  background: var(--color-group);
  color: var(--color-accent);
  font-size: 1.5rem;
  line-height: 1;
`;

export const SearchField = styled.div`
  display: grid;
  gap: 0.3rem;
  padding: 0 max(1rem, env(safe-area-inset-right)) 0.5rem max(1rem, env(safe-area-inset-left));
  color: var(--color-muted);
  font-size: 0.875rem;

  div { position: relative; }

  input {
    width: 100%;
    min-height: 3rem;
    padding: 0.5rem 3.25rem 0.5rem 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: 0.75rem;
    background: var(--color-group);
    color: var(--color-text);
    font: inherit;
    font-size: 1rem;
  }

  input::-webkit-search-cancel-button { display: none; }

  @media ${SHORT_LANDSCAPE} {
    grid-column: 2;
    min-width: 0;
    padding: 0 0.75rem 0 0.4rem;

    label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
`;

export const SearchModes = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.25rem;
  margin: 0 max(1rem, env(safe-area-inset-right)) 0.75rem max(1rem, env(safe-area-inset-left));
  padding: 0.25rem;
  border-radius: 0.85rem;
  background: var(--color-group);

  button {
    min-height: 2.75rem;
    border: 0;
    border-radius: 0.6rem;
    background: transparent;
    color: var(--color-text);
    font-weight: 650;
  }

  button[aria-pressed="true"] {
    background: var(--color-surface);
    color: var(--color-accent);
    box-shadow: 0 1px 3px #15313920;
  }

  @media ${SHORT_LANDSCAPE} {
    grid-column: 1;
    grid-row: 3;
    margin: 0.25rem 0.4rem 0.25rem 0.75rem;
    button { min-height: 2rem; }
  }
`;

export const ClearSearchButton = styled.button`
  position: absolute;
  inset: 50% 0.125rem auto auto;
  transform: translateY(-50%);
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 0.625rem;
  background: transparent;
  color: var(--color-accent);
  font-size: 1.5rem;
  line-height: 1;
`;

export const EmptyResult = styled.p`
  grid-column: 1 / -1;
  margin: 0;
  padding: 0.5rem 0;
  color: var(--color-muted);
`;

export const NetworkOption = styled.div`
  padding: 0.25rem max(1rem, env(safe-area-inset-right)) 0.75rem max(1rem, env(safe-area-inset-left));
  border-bottom: 1px solid var(--color-border);
  ${({ $pointActions }) => $pointActions && `
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    button { width: auto; padding-inline: 0.75rem; }
  `}

  @media ${SHORT_LANDSCAPE} {
    grid-column: 2;
    grid-row: 3;
    padding: 0.25rem 0.75rem 0.25rem 0.4rem;
    border-bottom: 0;
    button { min-height: 2.4rem; }
  }
`;

export const LineGrid = styled.div`
  display: grid;
  grid-template-columns: ${({ $list }) => $list ? 'minmax(0, 1fr)' : 'repeat(auto-fill, minmax(3.35rem, 1fr))'};
  gap: 0.5rem;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0.75rem max(1rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));

  @media (max-height: 34rem) { overflow: visible; }
  @media ${SHORT_LANDSCAPE} {
    grid-column: 1 / -1;
    padding-top: 0.4rem;
  }
`;

export const LineOption = styled.button`
  width: 100%;
  min-height: 3rem;
  padding: 0.45rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-group);
  color: var(--color-text);
  font-weight: 650;

  &[aria-pressed="true"] {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
    color: var(--color-accent);
  }
`;

export const StopOption = styled(LineOption)`
  display: grid;
  gap: 0.2rem;
  padding: 0.55rem 0.75rem;
  text-align: left;
  font-size: 1rem;
  border: none;
  padding: 0.85rem 1rem;

  &:disabled { cursor: default; opacity: 0.65; }

  span {
    color: var(--color-muted);
    font-size: 0.8rem;
    font-weight: 500;
  }
`;
