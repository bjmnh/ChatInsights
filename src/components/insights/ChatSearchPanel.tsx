import React, { useState } from 'react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import type { CaseFile } from '../../lib/insights/merge';
import { formatFiledDate } from '../../lib/insights/hydratePremium';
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
    <section className="mb-12 rounded-xl border border-white/15 bg-slate-900/50 p-5" data-testid="chat-search">
      <h2 className="font-display text-3xl text-white">Search your chats</h2>
      <p className="mt-2 text-sm text-gray-300">Keyword search runs immediately on this device. Search by meaning stays optional and downloads a small model only if you turn it on.</p>
      {!conversations.length && (
        <p className="mt-3 text-sm text-amber-100" data-testid="search-reattach">The raw export is not on this device. Search uses the case-file facts. Re-attach the export to search the full chats.</p>
      )}
      <label className="mt-4 block text-sm text-gray-200">
        Search
        <input
          value={query}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            void runSearch(next);
          }}
          className="mt-1 w-full rounded-md border border-white/20 bg-black/30 p-2 text-white"
          data-testid="chat-search-input"
        />
      </label>
      <button
        type="button"
        className="mt-3 rounded-full border border-white/20 px-4 py-2 text-sm text-white disabled:opacity-50"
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
      {status && <p className="mt-2 text-sm text-gray-300" data-testid="semantic-status">{status.message}{status.total ? ` ${status.done ?? 0} of ${status.total}` : ''}</p>}
      <ul className="mt-4 space-y-3">
        {hits.map((hit) => (
          <li key={`${hit.kind}-${hit.id}-${hit.snippet}`}>
            <button
              type="button"
              className="w-full rounded-lg border border-white/10 p-3 text-left"
              onClick={() => hit.id && onOpen(hit.id, hit.quote)}
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-white">{hit.title}</span>
                {hit.date && <span className="font-mono text-xs text-gray-400">{formatFiledDate(hit.date) || hit.date}</span>}
                <span className="rounded-full border border-white/15 px-2 py-0.5 text-[11px] text-amber-100">{hit.badge}</span>
              </span>
              <span className="mt-1 block text-sm text-gray-300">{hit.snippet}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ChatSearchPanel;
