import React, { useState } from 'react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import type { CaseFile } from '../../lib/insights/merge';
import { formatFiledDate } from '../../lib/insights/hydratePremium';
import { QueryHighlight } from './QueryHighlight';
import {
  enableSemanticSearch,
  idbEmbeddingStore,
  keywordSearch,
  searchChats,
  SEMANTIC_MODEL_LABEL,
  type SearchHit,
  type SemanticProgress,
} from '../../lib/insights/semanticSearch';

const ChatSearchPanel: React.FC<{
  caseFile: CaseFile;
  conversations: NormalizedConversation[];
  onOpen: (id: string, quote: string | null) => void;
}> = ({ caseFile, conversations, onOpen }) => {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [status, setStatus] = useState<SemanticProgress | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const runSearch = async (next = query) => {
    if (!next.trim()) {
      setHits([]);
      return;
    }
    setHits(ready ? await searchChats(next, conversations, caseFile) : keywordSearch(next, conversations, caseFile));
  };

  return (
    <section id="search" className="mb-12 scroll-mt-28 rounded border border-border bg-card p-5" data-testid="chat-search">
      <h2 className="font-display text-3xl text-foreground">Search your chats</h2>
      <p className="mt-2 text-sm text-muted-foreground">Keyword search runs immediately on this device. Search by meaning stays optional and downloads a small model only if you turn it on.</p>
      <p className="mt-2 text-sm text-muted-foreground">Keyword results match the words you typed in a chat. Case file results match a fact the report already pulled out.</p>
      {!conversations.length && (
        <p className="mt-3 text-sm text-foreground" data-testid="search-reattach">The raw export is not on this device. Search uses the case-file facts. Re-attach the export to search the full chats.</p>
      )}
      <label className="mt-4 block text-sm text-foreground">
        Search
        <input
          value={query}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            void runSearch(next);
          }}
          className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-foreground"
          data-testid="chat-search-input"
        />
      </label>
      <button
        type="button"
        className="mt-3 rounded-sm border border-border px-4 py-2 text-sm text-foreground disabled:opacity-50"
        disabled={busy || ready || !conversations.length}
        data-testid="enable-semantic"
        onClick={() => {
          setBusy(true);
          enableSemanticSearch(conversations, idbEmbeddingStore(), setStatus).then(async (ok) => {
            setReady(ok);
            setBusy(false);
            if (!query.trim()) return;
            setHits(ok ? await searchChats(query, conversations, caseFile) : keywordSearch(query, conversations, caseFile));
          }).catch(() => {
            setBusy(false);
            setStatus({ phase: 'error', message: 'Search by meaning could not start. Keyword search still works.' });
          });
        }}
      >
        {ready ? 'Search by meaning is on' : `Enable search by meaning (${SEMANTIC_MODEL_LABEL})`}
      </button>
      {status && <p className="mt-2 text-sm text-muted-foreground" data-testid="semantic-status">{status.message}{status.total ? ` ${status.done ?? 0} of ${status.total}` : ''}</p>}
      <ul className="mt-4 space-y-3">
        {hits.map((hit) => (
          <li key={`${hit.kind}-${hit.id}-${hit.snippet}`}>
            <button
              type="button"
              className="w-full rounded-lg border border-border p-3 text-left"
              onClick={() => hit.id && onOpen(hit.id, hit.quote)}
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-foreground"><QueryHighlight text={hit.title} query={query} /></span>
                {hit.typeLabel && <span className="rounded-sm border border-border bg-inset px-2 py-0.5 font-mono text-xs text-foreground">{hit.typeLabel}</span>}
                {hit.date && <span className="font-mono text-xs text-muted-foreground">{formatFiledDate(hit.date) || hit.date}</span>}
                <span className="rounded-sm border border-border px-2 py-0.5 text-xs text-foreground">{hit.badge}</span>
              </span>
              <span className="mt-1 block text-sm text-muted-foreground"><QueryHighlight text={hit.snippet} query={query} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ChatSearchPanel;
