import styled from 'styled-components';
import { COMPARISON_COLOR, ROUTE_COLOR } from '../map/route-colors.js';

export const Planner = styled.section`
  display: grid;
  min-width: 0;
  gap: 0.45rem;

  h2, h3, p { margin: 0; }
  h2 { font-size: 0.98rem; }
  h3 { font-size: 0.82rem; }
`;

export const PlannerHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
`;

export const PlannerPoints = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4rem;

  button {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
    min-height: 2.85rem;
    padding: 0.3rem 0.45rem;
    border: 1px solid var(--color-border);
    border-radius: 0.65rem;
    background: #f7faf9;
    color: var(--color-text);
    font-weight: 650;
    font-size: 0.85rem;
    text-align: left;
  }

  i {
    display: grid;
    place-items: center;
    flex: none;
    width: 1.35rem;
    height: 1.35rem;
    border-radius: 50%;
    background: #245ac4;
    color: #fff;
    font-style: normal;
  }

  button:nth-child(2) i { background: #a42d51; }
  span, strong { min-width: 0; }
  strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { display: block; color: var(--color-muted); font-weight: 500; }
`;

export const RadiusControls = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem 0.35rem;
  color: var(--color-muted);
  font-size: 0.78rem;

  button {
    min-height: 2.75rem;
    padding: 0.25rem 0.55rem;
    border: 1px solid var(--color-border);
    border-radius: 0.6rem;
    background: var(--color-surface);
    color: var(--color-text);
    font-weight: 650;
  }

  button[aria-pressed="true"] {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
    color: var(--color-accent);
  }
`;

export const PlannerResults = styled.div`
  min-width: 0;
  max-height: clamp(7rem, 26dvh, 17rem);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0.2rem;

  ul { display: grid; gap: 0.3rem; padding: 0; margin: 0; list-style: none; }
  ul ul { margin-block-end: 0.3rem; }
  section + section { margin-top: 0.65rem; }
  h3 { margin-bottom: 0.25rem; }

  @media (orientation: landscape) and (min-width: 32rem) and (max-height: 36rem) {
    max-height: none;
    overflow: visible;
  }
`;

export const PlannerResult = styled.button`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.38rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 0.65rem;
  background: #f7faf9;
  color: var(--color-text);
  font-size: 0.83rem;
  text-align: left;

  &[aria-pressed="true"], &[aria-expanded="true"] {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
  }

  small { display: block; color: var(--color-muted); margin-top: 0.12rem; }
  > span:last-child { white-space: nowrap; color: var(--color-muted); }
`;

export const ServiceChips = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem;

  b {
    display: grid;
    place-items: center;
    min-width: 1.85rem;
    padding: 0.18rem 0.3rem;
    border-radius: 0.35rem;
    background: ${ROUTE_COLOR};
    color: #fff;
    font-size: 0.75rem;
  }
  b + b { background: ${COMPARISON_COLOR}; }
`;

export const PlannerSteps = styled.div`
  display: grid;
  gap: 0.35rem;
  padding: 0.6rem;
  color: var(--color-text);
  font-size: 0.82rem;

  ol { display: grid; gap: 0.3rem; padding-left: 1.25rem; margin: 0; }
  small { color: var(--color-muted); }
`;

export const Crosshair = styled.div`
  position: absolute;
  z-index: 450;
  inset: 50% auto auto 50%;
  display: grid;
  place-items: center;
  width: 2.3rem;
  height: 2.3rem;
  transform: translate(-50%, -50%);
  border: 2px solid #fff;
  border-radius: 50%;
  background: ${({ $origin }) => $origin ? '#245ac4' : '#a42d51'};
  color: #fff;
  box-shadow: 0 1px 5px #15313980;
  font-size: 1.2rem;
  font-weight: 700;
  pointer-events: none;
`;

export const PickActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;

  button:first-child { background: var(--color-accent); color: #fff; }
`;
