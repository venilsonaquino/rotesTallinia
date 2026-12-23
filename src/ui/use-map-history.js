import { useCallback, useState } from 'react';

function initialHistory(selection) {
  return { entries: [{ selection, view: null }], index: 0 };
}

export function useMapHistory(initialSelection, mapRef) {
  const [history, setHistory] = useState(() => initialHistory(initialSelection));
  const { entries, index } = history;

  const setSelection = useCallback((update, previousView, nextView = null) => {
    const view = previousView ?? mapRef.current?.getView();
    setHistory((current) => {
      const { entries, index } = current;
      const selection = entries[index].selection;
      const next = typeof update === 'function' ? update(selection) : update;
      if (next === selection || Object.keys(next).every((key) => next[key] === selection[key])) return current;
      return {
        entries: [...entries.slice(0, index), { selection, view }, { selection: next, view: nextView }],
        index: index + 1,
      };
    });
  }, [mapRef]);

  function rememberView() {
    const view = mapRef.current?.getView();
    setHistory((current) => ({
      ...current,
      entries: current.entries.map((entry, position) => position === current.index ? { ...entry, view } : entry),
    }));
  }

  function move(delta, previousView) {
    const view = previousView ?? mapRef.current?.getView();
    setHistory((current) => {
      const index = current.index + delta;
      if (!current.entries[index]) return current;
      const entries = current.entries.map((entry, position) => position === current.index ? { ...entry, view } : entry);
      return { entries, index };
    });
  }

  return {
    ...entries[index], setSelection, move, rememberView,
    reset: (selection) => setHistory(initialHistory(selection)),
    canGoBack: index > 0,
    canGoForward: index < entries.length - 1,
  };
}
