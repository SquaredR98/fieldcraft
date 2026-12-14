'use client';

import { useCallback, useRef, useState } from 'react';
import { useSearchShortcut } from '@/hooks/docs/useSearchShortcut';
import { openDocsSearch } from '@/utils/docs/open-search';
import { SearchDialog } from './SearchDialog';
import './styles.css';

interface DocsSearchProps {
  /** The docs version to search: the one being read. */
  tag: 'v1' | 'v2';
}

/** The search box in the docs top bar, and the dialog it opens. */
export function DocsSearch({ tag }: DocsSearchProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);
  useSearchShortcut(show);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="fc-docs-search__trigger"
        onClick={show}
        aria-label="Search docs"
        aria-keyshortcuts="Meta+K Control+K /"
      >
        <span className="fc-docs-search__slash" aria-hidden="true">
          /
        </span>
        <span className="fc-docs-search__placeholder">Search docs...</span>
        <kbd className="fc-docs-search__kbd">⌘K</kbd>
      </button>
      {open && <SearchDialog tag={tag} onClose={hide} />}
    </>
  );
}

/** A search icon for the top bar's control strip, on screens too narrow for the box. */
export function DocsSearchButton() {
  return (
    <button
      type="button"
      className="fc-docs-topbar__strip-btn fc-docs-search__icon"
      onClick={openDocsSearch}
      aria-label="Search docs"
      title="Search docs"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    </button>
  );
}
