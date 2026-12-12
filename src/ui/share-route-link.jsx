import React, { useEffect, useRef, useState } from 'react';
import { buildRouteLink } from '../data/route-link.js';
import { Notice } from './route-panel.styles.js';
import { ShareButton, ShareControls, ShareIcon, ShareInput } from './share-route-link.styles.js';

export function ShareRouteLink({ selection }) {
  const [status, setStatus] = useState('');
  const inputRef = useRef(null);
  const url = buildRouteLink(window.location.href, selection);

  useEffect(() => {
    if (status === 'manual') {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [status]);

  async function copyLink() {
    setStatus('copying');
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <ShareControls>
      <ShareButton type="button" aria-label="Compartilhar link" title="Compartilhar link"
        onClick={copyLink} disabled={status === 'copying'}>
        <ShareIcon aria-hidden="true" />
        Compartilhar link
      </ShareButton>
      {status === 'manual' && (
        <ShareInput ref={inputRef} aria-label="Link da seleção" readOnly value={url}
          onFocus={(event) => event.currentTarget.select()} />
      )}
      <Notice role="status">
        {status === 'copied' && 'Link copiado.'}
        {status === 'manual' && 'Copie o link no campo acima.'}
      </Notice>
    </ShareControls>
  );
}
