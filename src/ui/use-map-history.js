import { useCallback, useEffect, useRef, useState } from 'react';

// Leave selection and GPS data in memory. Browser history needs only an entry key.
export function useMapHistory(initialSelection, mapRef) {
  const [entry, setEntry] = useState({ selection: initialSelection, view: null });
  const current = useRef(entry);
  const entries = useRef(new Map());
  const onNavigate = useRef(null);
  const key = useRef(0);

  useEffect(() => {
    window.history.replaceState({ mapKey: 0 }, '');
    function navigate(event) {
      const target = event.state?.mapKey;
      document.querySelector('dialog[open]')?.close();
      if (target === key.current || !entries.current.has(target)) return;
      entries.current.set(key.current, { ...current.current, view: mapRef.current?.getView() });
      key.current = target;
      current.current = entries.current.get(target);
      onNavigate.current?.();
      setEntry(current.current);
    }
    window.addEventListener('popstate', navigate);
    return () => window.removeEventListener('popstate', navigate);
  }, [mapRef]);

  const setSelection = useCallback((update, previousView, nextView = null, replace = false) => {
    const selection = current.current.selection;
    const next = typeof update === 'function' ? update(selection) : update;
    if (next === selection || Object.keys(next).every((field) => next[field] === selection[field])) return;
    if (!replace) {
      entries.current.set(key.current, {
        selection, view: previousView ?? mapRef.current?.getView(),
      });
      // Choosing a result consumes the open search dialog's entry.
      const method = window.history.state?.mapDialog ? 'replaceState' : 'pushState';
      key.current += 1;
      window.history[method]({ mapKey: key.current }, '');
      for (const id of entries.current.keys()) {
        if (id >= key.current) entries.current.delete(id);
      }
    }
    current.current = { selection: next, view: nextView };
    setEntry(current.current);
  }, [mapRef]);

  function rememberView() {
    current.current = { ...current.current, view: mapRef.current?.getView() };
    setEntry(current.current);
  }

  return {
    ...entry, setSelection, rememberView, onNavigate,
    reset: (selection) => setSelection(selection, null, null, true),
  };
}

export function openSearch(dialog) {
  dialog.showModal();
  const state = window.history.state;
  if (!state?.mapDialog) window.history.pushState({ mapKey: state?.mapKey, mapDialog: true }, '');
  dialog.addEventListener('close', () => {
    if (window.history.state?.mapDialog && !document.querySelector('dialog[open]')) {
      window.history.back();
    }
  }, { once: true });
}
