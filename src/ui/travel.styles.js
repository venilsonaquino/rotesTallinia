import styled, { css } from 'styled-components';

const action = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-width: 0;
  min-height: 3rem;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  font-weight: 700;
  font-size: 0.9rem;
  line-height: 1.25;
  color: var(--color-accent);
  background: var(--color-surface);
  overflow-wrap: anywhere;
  &:disabled { opacity: 0.65; cursor: default; }
`;

export const TravelAction = styled.button`
  ${action}
  width: 100%;
  ${({ $primary }) => $primary && css`color: #fff; background: var(--color-fill); border-color: var(--color-accent);`}
  ${({ $soft }) => $soft && css`background: var(--color-accent-soft);`}
  ${({ $danger }) => $danger && css`color: var(--color-danger); border-color: #e8cccc;`}
`;

export const TextAction = styled.button`
  ${action}
  min-height: 2.75rem;
  border: 0;
  padding-inline: 0.3rem;
  background: transparent;
`;

export const TravelHeading = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
`;

export const TravelIdentity = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;

  > strong {
    display: grid;
    place-items: center;
    min-width: 3.125rem;
    min-height: 2.75rem;
    padding: 0.4rem;
    border-radius: 0.65rem;
    color: #fff;
    background: var(--color-fill);
    font-weight: 750;
  }
  small { display: block; color: var(--color-muted); font-size: 0.75rem; }
  b { font-size: 0.95rem; line-height: 1.3; overflow-wrap: anywhere; }
`;

export const StageBadge = styled.span`
  border-radius: 1rem;
  padding: 0.2rem 0.6rem;
  background: var(--color-accent-soft);
  color: var(--color-accent);
  font-size: 0.75rem;
  font-weight: 700;
  text-align: center;
`;

export const PreparationSteps = styled.div`
  display: flex;
  gap: 0.75rem;
  justify-content: space-between;
  font-size: 0.75rem;
  font-weight: 650;
  color: var(--color-muted);
  > span { display: flex; align-items: center; gap: 0.35rem; }
  > :first-child { color: var(--color-accent); }
  i {
    display: grid;
    place-items: center;
    border-radius: 50%;
    width: 1.4rem;
    height: 1.4rem;
    flex: none;
    font-style: normal;
    background: var(--color-group);
  }
  > :first-child i { background: var(--color-accent-soft); }
`;

export const BoardingCard = styled.div`
  display: grid;
  gap: 0.45rem;
  min-width: 0;
  padding: 0.65rem 0.8rem;
  background: var(--color-group);
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  h2 { margin: 0; font-size: 1.1rem; overflow-wrap: anywhere; }
  small { color: var(--color-muted); font-size: 0.78rem; font-weight: 650; }
  small + strong { display: block; font-size: 1.05rem; overflow-wrap: anywhere; }
  p { margin: 0; font-size: 0.8rem; color: var(--color-muted); }
`;

export const NextStopCard = styled.section`
  display: grid;
  gap: 0.3rem;
  padding: 0.75rem 0.95rem;
  min-width: 0;
  background: ${({ $paused }) => $paused ? 'var(--color-warning-bg)' : 'var(--color-group)'};
  border: 1px solid ${({ $paused }) => $paused ? '#e2d4b8' : '#c1e0d9'};
  border-radius: 0.95rem;

  .label { display: flex; align-items: center; gap: 0.45rem; color: ${({ $paused }) => $paused ? 'var(--color-warning)' : 'var(--color-success)'}; font-size: 0.86rem; font-weight: 750; }
  .label::before { content: ''; width: 0.65rem; height: 0.65rem; border-radius: 50%; background: currentColor; flex: none; }
  h2 { margin: 0; color: var(--color-text); font-size: clamp(2rem, 8vw, 2.4rem); line-height: 1.12; letter-spacing: -0.035em; font-weight: 790; overflow-wrap: anywhere; }
  small { color: var(--color-muted); font-size: 0.8rem; }
  [role="progressbar"] {
    height: 0.35rem;
    background: var(--color-group);
    border-radius: 1rem;
    overflow: hidden;
    margin-top: 0.5rem;
  }
  [role="progressbar"] span { display: block; height: 100%; background: var(--color-accent); border-radius: 1rem; }
  footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 0.6rem; color: var(--color-muted); font-size: 0.77rem; }
  footer strong { color: ${({ $paused }) => $paused ? 'var(--color-warning)' : 'var(--color-accent)'}; }
`;

export const TravelActions = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4rem;
  > button { min-height: 2.75rem; padding-inline: 0.35rem; font-size: 0.84rem; }
`;

export const LocationWarning = styled.section`
  display: grid;
  gap: 0.35rem;
  padding: 0.65rem 0.75rem;
  border: 1px solid #efd5a1;
  border-radius: 0.75rem;
  color: var(--color-warning);
  background: var(--color-warning-bg);
  font-size: 0.82rem;
  p { margin: 0; }
  button { justify-self: start; color: var(--color-warning); border: 1px solid #dec08d; padding-inline: 0.6rem; }
`;

export const TravelDialogStyle = styled.dialog`
  width: min(440px, calc(100% - 1.75rem));
  max-height: calc(100dvh - 1.5rem);
  margin: auto;
  padding: 1rem;
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: 1.25rem;
  color: var(--color-text);
  background: var(--color-surface);
  box-shadow: 0 15px 50px #102e3350;
  &[open] { display: grid; gap: 0.75rem; }
  &::backdrop { background: #15313980; }
  h2 { font-size: 1.2rem; margin: 0; min-width: 0; }
  p { color: var(--color-muted); font-size: 0.88rem; margin: 0; }
  label { color: var(--color-muted); font-size: 0.8rem; font-weight: 650; }
  input { width: 100%; min-height: 3rem; padding: 0.65rem; border: 1px solid var(--color-border); border-radius: 0.75rem; font: inherit; }
  ul { display: grid; gap: 0.35rem; list-style: none; padding: 0.25rem; margin: 0; max-height: 45dvh; overflow-y: auto; }
`;

export const TravelChoice = styled.button`
  ${action}
  justify-content: start;
  text-align: left;
  width: 100%;
  min-height: 3.25rem;
  color: var(--color-text);
  background: var(--color-group);
  &[aria-pressed="true"] { border: 2px solid var(--color-accent); color: var(--color-accent); background: var(--color-accent-soft); }
  small { display: block; font-size: 0.75rem; color: var(--color-muted); font-weight: 500; }
`;
