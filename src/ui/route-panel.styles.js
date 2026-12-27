import styled, { css } from 'styled-components';
import { COMPARISON_COLOR } from '../map/route-colors.js';

const field = css`
  width: 100%;
  min-height: 3rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-group);
  color: var(--color-text);
  font-weight: 650;
`;

export const Panel = styled.section`
  display: grid;
  gap: 0.75rem;
  width: 100%;
  position: relative;
  z-index: 1;
  box-shadow: 0 -4px 24px #17213914;
  grid-template-columns: minmax(0, 1fr);
  > button[data-origin] {
    display: grid;
    grid-template-columns: minmax(0,1fr) auto;
    align-items: center;
    text-align: left;
    min-height: 3rem;
    padding: 0 0.25rem;
    color: var(--color-text);
    strong { grid-row: 2; overflow-wrap: anywhere; font-size: 1.05rem; }
    span:first-child { color: var(--color-muted); font-weight: 500; font-size: 0.875rem; }
    span:last-child { grid-column: 2; grid-row: 1 / 3; color: var(--color-accent); }
  }
  > button[data-nearby] {
    background: var(--color-group);
    justify-content: flex-start;
    padding-inline: 1rem;
    gap: 0.8rem;
    min-height: 3.25rem;
    border: 0;
    border-radius: 1rem;
    color: var(--color-text);
    font-size: 1rem;
    font-weight: 550;
    svg { color: var(--color-accent); }
  }
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  align-content: start;
  padding: 0.75rem max(0.875rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(0.875rem, env(safe-area-inset-left));
  background: var(--color-surface);
  border-radius: 1.55rem 1.55rem 0 0;

  @media (min-width: 47.5rem), (orientation: landscape) and (min-width: 35rem) and (max-height: 38.75rem) {
    padding: 1.5rem;
    border-radius: 0;
    box-shadow: -2px 0 18px #15313914;
  }
`;

export const LineSelector = styled.button`
  ${field}
  display: grid;
  grid-template-areas: 'label arrow' 'value arrow';
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  text-align: left;
  padding: 0.45rem 0.75rem;

  &::after {
    grid-area: arrow;
    content: "";
    width: 0.55rem;
    height: 0.55rem;
    border-bottom: 2px solid currentColor;
    border-right: 2px solid currentColor;
    transform: translateY(-0.15rem) rotate(45deg);
  }

  ${({ $search }) => $search && css`
    grid-template-areas: none;
    grid-template-columns: auto 1fr;
    gap: 0.75rem;
    min-height: 3.25rem;
    padding-inline: 1rem;
    border-radius: 1rem;
    border: 0;
    color: var(--color-text);
    font-weight: 550;
    > :first-child { color: var(--color-accent); }

    &::after { display: none; }
  `}
`;

export const NetworkSearch = styled.div`
  display: grid;
  gap: 0.75rem;

  > :first-child { min-width: 0; }
`;

export const HomeHeading = styled.h2`
  margin: 0.4rem 0 0.5rem;
  font-size: clamp(1.55rem, 6vw, 2rem);
  letter-spacing: -0.04em;
  line-height: 1.15;
`;

export const DestinationButton = styled.button`
  justify-content: center;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  min-height: 3.75rem;
  border: 0;
  border-radius: 1rem;
  background: var(--color-fill);
  color: #fff;
  font-size: 1.125rem;
  font-weight: 650;
  svg { width: 1.4rem; height: 1.4rem; }
`;

export const SearchIcon = styled.span`
  position: relative;
  width: 0.95rem;
  height: 0.95rem;
  margin: 0 0.35rem 0 0.1rem;
  border: 2px solid currentColor;
  border-radius: 50%;

  &::after {
    content: "";
    position: absolute;
    right: -0.37rem;
    bottom: -0.18rem;
    width: 0.45rem;
    height: 2px;
    border-radius: 2px;
    background: currentColor;
    transform: rotate(45deg);
  }
`;

export const FieldLabel = styled.span`
  color: var(--color-muted);
  font-size: 0.8rem;
  font-weight: 500;
`;

export const DirectionSelect = styled.select`
  ${field}
  min-width: 0;
  border-color: transparent;
  background: transparent;
  padding: 0.35rem 0.3rem;
  text-overflow: ellipsis;
  cursor: pointer;
`;

export const RouteHeader = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.45rem;
`;

export const LineChip = styled.button`
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.35rem 0.6rem;
  border: 0;
  border-radius: 0.65rem;
  background: ${({ $comparison }) => $comparison ? COMPARISON_COLOR : 'var(--color-bus)'};
  color: #fff;
  font-weight: 750;
`;

export const MenuToggle = styled.button`
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-accent);
  font-weight: 700;
  font-size: 1.25rem;
  line-height: 1;
`;

export const Notice = styled.p`
  margin: 0;
  color: var(--color-muted);
  font-size: 0.875rem;
  line-height: 1.4;
`;

export const ComparisonAction = styled.button`
  justify-self: start;
  min-height: 2.75rem;
  padding: 0.35rem 0.65rem;
  border: 0;
  border-radius: 0.65rem;
  background: var(--color-accent-soft);
  color: var(--color-accent);
  font-size: 0.875rem;
  font-weight: 650;
`;

export const ReturnActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
`;

export const StopServices = styled.section`
  display: grid;
  gap: 0.4rem;

  h2 {
    font-size: 0.9rem;
    margin: 0;
  }

  ul {
    display: grid;
    gap: 0.35rem;
    max-height: 25dvh;
    min-height: 0;
    margin: 0;
    padding: 0.25rem;
    list-style: none;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
`;

export const ServiceButton = styled.button`
  ${field}
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.4rem 0.65rem;
  text-align: left;
  font-size: 0.9rem;

  strong {
    min-width: 2.5rem;
    padding: 0.25rem 0.4rem;
    border-radius: 0.4rem;
    background: var(--color-fill);
    color: #fff;
    text-align: center;
  }

  small {
    margin-left: auto;
    color: var(--color-muted);
    white-space: nowrap;
  }
`;
