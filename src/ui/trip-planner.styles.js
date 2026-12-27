import styled from 'styled-components';
import { COMPARISON_COLOR } from '../map/route-colors.js';

export const Planner = styled.section`
  display: grid;
  min-width: 0;
  gap: 0.5rem;
  grid-template-columns: minmax(0, 1fr);

  h2, h3, p { margin: 0; }
  h2 { font-size: 1.24rem; letter-spacing: -0.025em; }
  h3 { font-size: 1rem; }
  h4 { margin: 0; font-size: 1rem; }
  button { cursor: pointer; }
  .map-toggle {
    color: var(--color-accent);
    background: var(--color-accent-soft);
    font-weight: 650;
    min-height: 3rem;
    border-radius: 0.875rem;
    border: 0;
  }
  &[data-map-open] > :not(:first-child):not(.map-toggle) { display: none; }
  .map-toggle { padding-inline: 0.6rem; }
  .sort {
    justify-self: end;
    min-height: 2.75rem;
    color: var(--color-accent);
    background: transparent;
    border: 0;
    font-weight: 650;
    font-size: 0.925rem;
  }
  @media (max-width: 22rem) {
    > div:first-child { min-height: 3rem; }
    h3 { margin: 0; }
  }
  section, ul, li { min-width: 0; }
  section li > button { scroll-margin-block: 0.5rem; }
  .close {
    min-height: 3rem;
    padding: 0 0.5rem;
    background: transparent;
    border: 0;
    color: var(--color-accent);
    font-weight: 650;
  }
  .boarding { display: block; overflow-wrap: anywhere; margin-top: 0.25rem; font-size: 1.125rem; }
  @media (max-width: 22rem), (max-height: 38rem) {
    gap: 0.25rem;
    h2 { font-size: 1rem; }
    .boarding { font-size: 1rem; }
  }
`;

export const PlannerHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  h2 { flex: 1; }
  @media (max-width: 22rem) {
    button { font-size: 0.875rem; }
  }
`;

export const PlannerPoints = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: 0.4rem;

  button {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    min-width: 0;
    min-height: 3.5rem;
    padding: 0.3rem 0.45rem;
    border: 1px solid var(--color-border);
    border-radius: 0.65rem;
    background: var(--color-group);
    color: var(--color-text);
    font-weight: 650;
    font-size: 0.925rem;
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
  strong { display: block; overflow-wrap: anywhere; }
  @media (max-width: 22rem) {
    gap: 0;
    button { min-height: 3rem; padding: 0.25rem 0.5rem; border: 0; border-radius: 0; }
    button:first-child { border-radius: 0.75rem 0.75rem 0 0; }
    button:last-child { border-radius: 0 0 0.75rem 0.75rem; }
    span { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem; }
    small { font-size: 0.875rem; }
  }
  small { display: block; color: var(--color-muted); font-weight: 500; }
`;

export const RadiusControls = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem 0.35rem;
  color: var(--color-muted);
  font-size: 0.82rem;
  button {
    flex: 1;
    min-width: 2.75rem;
    min-height: 2.75rem;
    padding: 0.25rem;
    white-space: nowrap;
    border: 1px solid var(--color-border);
    border-radius: 0.6rem;
    background: var(--color-surface);
    color: var(--color-text);
    font-weight: 650;
  }

  @media (max-width: 22rem) { span { flex-basis: 100%; } }

  button[aria-pressed="true"] {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
    color: var(--color-accent);
  }
`;

export const PlannerResults = styled.div`
  min-width: 0;
  padding: 0.2rem;

  ul { display: grid; gap: 0.3rem; padding: 0; margin: 0; list-style: none; }
  ul ul { margin-block-end: 0.3rem; }
  section + section { margin-top: 0.65rem; }
  h3 { margin-bottom: 0.25rem; }
`;

export const PlannerResult = styled.button`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.65rem;
  background: var(--color-group);
  color: var(--color-text);
  font-size: 0.96rem;
  text-align: left;

  &[aria-pressed="true"], &[aria-expanded="true"] {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
  }

  @media (max-width: 22rem) {
    padding: 0.5rem;
    .boarding { line-height: 1.2; }
  }
  small { display: block; overflow-wrap: anywhere; font-size: 0.825rem; color: var(--color-muted); margin-top: 0.25rem; }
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
    background: var(--color-bus);
    color: #fff;
    font-size: 0.75rem;
  }
  b + b { background: ${COMPARISON_COLOR}; }
`;

export const PlannerSteps = styled.div`
  display: grid;
  gap: 0.35rem;
  padding: 0.75rem 0.5rem;
  button {
    background: var(--color-fill);
    color: white;
    font-weight: 650;
    margin-top: 0.5rem;
    border: 0;
    border-radius: 0.875rem;
    min-height: 3rem;
    padding: 0.5rem 1rem;
    font-size: 1rem;
  }
  color: var(--color-text);
  font-size: 0.93rem;

  li::marker { color: var(--color-accent); font-weight: 700; }
  ol { display: grid; gap: 0.65rem; padding-left: 1.25rem; margin: 0; }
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

  button:first-child { background: var(--color-fill); color: #fff; }
`;


export const JourneyTools = styled.div`
  display: grid;
  gap: 0.5rem;
  button, summary {
    min-height: 3rem;
    padding: 0.75rem;
    border: 0;
    font-size: 1rem;
    border-radius: 0.875rem;
    color: var(--color-accent);
    background: var(--color-group);
    font-weight: 600;
    cursor: pointer;
  }
  button:first-child, button[aria-pressed="true"] { background: var(--color-accent-soft); }
  button[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--color-accent); }
  details { line-height: 1.5; color: var(--color-muted); }
`;
