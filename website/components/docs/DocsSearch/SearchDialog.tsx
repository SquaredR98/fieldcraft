'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useState } from 'react';
import { useDocsSearch } from 'fumadocs-core/search/client';
import { fetchClient } from 'fumadocs-core/search/client/fetch';
import { highlightParts } from '@/utils/docs/search-text';

type Result = { id: string; url: string; type: string; content: string };

interface SearchDialogProps {
  tag: 'v1' | 'v2';
  onClose: () => void;
}

function Highlighted({ content }: { content: string }) {
  return (
    <>
      {highlightParts(content).map((part, i) =>
        part.mark ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>,
      )}
    </>
  );
}

/** The search dialog: a search field over the version's pages and sections. */
export function SearchDialog({ tag, onClose }: SearchDialogProps) {
  const router = useRouter();
  const listId = useId();
  const client = useMemo(() => fetchClient({ api: '/api/search', tag }), [tag]);
  const { search, setSearch, query } = useDocsSearch({ client }, [tag]);
  const results = Array.isArray(query.data) ? (query.data as Result[]) : [];
  // The highlighted result belongs to one result list: new results start at the top.
  const [cursor, setCursor] = useState({ data: query.data, index: 0 });
  const active = cursor.data === query.data ? cursor.index : 0;
  const setActive = (next: number | ((i: number) => number)) =>
    setCursor({ data: query.data, index: typeof next === 'function' ? next(active) : next });

  const go = (url: string) => {
    onClose();
    router.push(url);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      go(results[active].url);
    }
  };

  const optionId = (i: number) => `${listId}-${i}`;

  return (
    <div className="fc-docs-search__backdrop" onMouseDown={onClose}>
      <div
        className="fc-docs-search__dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search docs"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="fc-docs-search__field">
          <input
            type="search"
            className="fc-docs-search__input"
            placeholder={tag === 'v2' ? 'Search the 2.0 docs' : 'Search the 1.x docs'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={onKeyDown}
            autoFocus
            role="searchbox"
            aria-controls={listId}
            aria-activedescendant={results[active] ? optionId(active) : undefined}
          />
          <kbd className="fc-docs-search__kbd">Esc</kbd>
        </div>

        <div className="fc-docs-search__body">
          {query.data === 'empty' && search ? (
            <p className="fc-docs-search__note">No results for &ldquo;{search}&rdquo;.</p>
          ) : query.data === 'empty' || !search ? (
            <p className="fc-docs-search__note">Type to search pages and sections.</p>
          ) : (
            <ul id={listId} className="fc-docs-search__results" role="listbox" aria-label="Results">
              {results.map((result, i) => (
                <li
                  key={result.id}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === active}
                  className="fc-docs-search__result"
                  data-type={result.type}
                  onMouseEnter={() => setActive(i)}
                >
                  <Link href={result.url} onClick={onClose}>
                    <Highlighted content={result.content} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {query.isLoading && <p className="fc-docs-search__note">Searching&hellip;</p>}
        </div>
      </div>
    </div>
  );
}
