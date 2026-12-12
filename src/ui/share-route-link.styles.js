import styled from 'styled-components';

export const ShareControls = styled.div`
  display: grid;
  gap: 0.3rem;
  min-width: 0;

  [role="status"]:empty { position: absolute; }
`;

export const ShareButton = styled.button`
  display: inline-flex;
  justify-self: start;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 0.65rem;
  background: var(--color-surface);
  color: var(--color-accent);
  font-size: 0.875rem;
  font-weight: 650;
`;

export const ShareIcon = styled.span`
  position: relative;
  width: 1rem;
  height: 0.75rem;
  margin-top: 0.35rem;
  border: 1.5px solid currentColor;
  border-top: 0;
  border-radius: 0.15rem;

  &::before {
    content: "";
    position: absolute;
    top: -0.5rem;
    left: calc(50% - 0.75px);
    width: 1.5px;
    height: 0.85rem;
    border-radius: 1px;
    background: currentColor;
  }

  &::after {
    content: "";
    position: absolute;
    top: -0.5rem;
    left: 50%;
    width: 0.46rem;
    height: 0.46rem;
    border-top: 1.5px solid currentColor;
    border-left: 1.5px solid currentColor;
    transform: translateX(-50%) rotate(45deg);
  }
`;

export const ShareInput = styled.input`
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.4rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 0.65rem;
  color: var(--color-text);
  font: inherit;
`;
