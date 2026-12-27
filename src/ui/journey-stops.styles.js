import styled from 'styled-components';

export const JourneyStopsPanel = styled.details`
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-group);

  summary {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
    padding: 0.45rem 0.75rem;
    border-radius: inherit;
    font-size: 0.9rem;
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker { display: none; }

  summary span {
    margin-left: auto;
    color: var(--color-muted);
  }

  summary::after {
    content: "";
    width: 0.45rem;
    height: 0.45rem;
    margin-inline: 0.15rem;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(45deg);
  }

  &[open] summary::after { transform: rotate(225deg); }
`;

export const JourneyStopList = styled.ol`
  display: grid;
  gap: 0.25rem;
  max-height: 26dvh;
  margin: 0;
  padding: 0.4rem;
  border-top: 1px solid var(--color-border);
  list-style: none;
  overflow-y: auto;
  overscroll-behavior: contain;
`;

export const JourneyStopButton = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.35rem 0.5rem;
  border: 1px solid transparent;
  border-radius: 0.55rem;
  background: transparent;
  color: var(--color-text);
  text-align: left;
  font-size: 0.85rem;

  small {
    display: block;
    color: var(--color-muted);
    font-size: 0.75rem;
  }

  &[aria-current="step"] {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
  }
`;

export const StopPosition = styled.span`
  display: grid;
  flex: 0 0 1.65rem;
  min-height: 1.65rem;
  place-items: center;
  border-radius: 50%;
  background: var(--color-accent-soft);
  color: var(--color-accent);
  font-weight: 650;
`;
