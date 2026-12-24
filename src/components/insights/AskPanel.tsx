import React, { useEffect, useMemo, useState } from 'react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import { askCaseFile, askEstimate, askUserPayload, compactFacts, NOT_IN_CASE_FILE, rememberQuestions, retrieveChats, type AskTurn } from '../../lib/insights/askCase';
import { retrieveChatsForAsk, semanticIndexReady } from '../../lib/insights/semanticSearch';
import type { CompleteRequest, CompleteResult } from '../../lib/insights/adapters';
import { formatCost } from '../../lib/insights/estimate';
import type { CaseFile } from '../../lib/insights/merge';
import { sourceChips } from '../../lib/insights/hydratePremium';
import type { AskKeyChoice } from '../../lib/insights/askKey';
import { ASK_PLACEHOLDER, askDisabledReason } from '../../lib/insights/askPanelState';
import { providerPreset } from '../../lib/insights/prices';
import { EvidenceChips } from '../reports/reportPolish';

function historyKey(file: CaseFile): string {
  return `ci-ask:${file.runId || file.filedAt || 'case'}`;
}

function loadHistory(file: CaseFile): AskTurn[] {
  try {
    const raw = sessionStorage.getItem(historyKey(file));
    const parsed = raw ? JSON.parse(raw) as AskTurn[] : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.reduce((history, turn) => rememberQuestions(history, turn), [] as AskTurn[]);
  } catch {
    return [];
  }
}

const AskPanel: React.FC<{
  caseFile: CaseFile;
  conversations: NormalizedConversation[];
  titles: Map<string, string>;
  order: Map<string, number>;
  prices: { input: number; output: number };
  budget?: { maxTokens?: number; maxDollars?: number };
  complete?: (request: CompleteRequest) => Promise<CompleteResult>;
  keyNote?: string;
  keyChoices?: AskKeyChoice[];
  onPickKey?: (choice: AskKeyChoice) => void;
  onCaseFile: (file: CaseFile) => void;
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
  sample?: boolean;
}> = ({ caseFile, conversations, titles, order, prices, budget, complete, keyNote, keyChoices, onPickKey, onCaseFile, onOpen, sample }) => {
  const [question, setQuestion] = useState('');
  const [searchChats, setSearchChats] = useState(false);
  const [history, setHistory] = useState<AskTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    setHistory(loadHistory(caseFile));
  }, [caseFile]);
  const [chatExcerpt, setChatExcerpt] = useState('');
  useEffect(() => {
    if (!searchChats) {
      setChatExcerpt('');
      return;
    }
    const questionText = question || 'placeholder';
    if (!semanticIndexReady()) {
      setChatExcerpt(retrieveChats(conversations, questionText));
      return;
    }
    let cancelled = false;
    retrieveChatsForAsk(conversations, questionText).then((excerpt) => {
      if (!cancelled) setChatExcerpt(excerpt);
    }).catch(() => {
      if (!cancelled) setChatExcerpt(retrieveChats(conversations, questionText));
    });
    return () => {
      cancelled = true;
    };
  }, [conversations, question, searchChats]);
  const preview = useMemo(() => {
    const facts = compactFacts(caseFile);
    return askEstimate(askUserPayload(facts, question || 'What does this file say?', chatExcerpt), prices);
  }, [caseFile, question, chatExcerpt, prices]);
  const canAsk = Boolean(complete) && !sample;
  const disabledReason = askDisabledReason({ sample, canAsk, question, busy });
  const ask = async () => {
    if (!canAsk || !complete || !question.trim()) return;
    setBusy(true);
    setError('');
    try {
      const result = await askCaseFile({
        file: caseFile,
        question,
        conversations,
        searchChats,
        prices,
        budget,
        complete,
      });
      const nextHistory = rememberQuestions(history, result.turn);
      setHistory(nextHistory);
      sessionStorage.setItem(historyKey(caseFile), JSON.stringify(nextHistory));
      if (result.ledger) onCaseFile({ ...caseFile, ledger: result.ledger });
      if (result.blocked) setError(result.blocked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The question could not be asked.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section id="ask" className="mb-12 scroll-mt-28 rounded border border-border bg-card p-5" data-testid="ask-panel">
      <h2 className="font-display text-3xl text-foreground">Ask the case file</h2>
      <p className="mt-2 text-sm text-muted-foreground">Answers use the facts in this file. A question that the file cannot support comes back as “{NOT_IN_CASE_FILE}”.</p>
      <label className="mt-4 block text-sm text-foreground">
        Question
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          placeholder={ASK_PLACEHOLDER}
          className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-foreground"
        />
      </label>
      <label className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={searchChats} disabled={!conversations.length} onChange={(event) => setSearchChats(event.target.checked)} data-testid="search-chats" />
        <span>Also search the original chats on this device. This sends short excerpts of the closest chats, not the whole export.</span>
      </label>
      <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="ask-estimate">About {formatCost(preview.dollars)} and {preview.tokens.toLocaleString()} tokens for this question.</p>
      {keyNote && !sample && <p className="mt-2 text-sm text-muted-foreground" data-testid="ask-key-note">{keyNote}</p>}
      {!canAsk && !sample && (keyChoices?.length ?? 0) > 1 && onPickKey && (
        <label className="mt-3 block text-sm text-foreground">
          Key for this question
          <select
            className="mt-1 block rounded-md border border-border bg-surface px-2 py-1 text-foreground"
            defaultValue=""
            data-testid="ask-key-picker"
            onChange={(event) => {
              const choice = keyChoices?.find((item) => `${item.source}:${item.provider}` === event.target.value);
              if (choice) onPickKey(choice);
            }}
          >
            <option value="">Choose a saved key</option>
            {keyChoices?.map((choice) => (
              <option key={`${choice.source}:${choice.provider}`} value={`${choice.source}:${choice.provider}`}>
                {providerPreset(choice.provider)?.label ?? choice.provider} · {choice.source === 'account' ? 'account' : 'this device'} · ••••{choice.hint}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" disabled={!canAsk || busy || !question.trim()} onClick={() => { ask().catch(() => undefined); }} className="rounded-sm bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {busy ? 'Asking…' : 'Ask'}
        </button>
        {disabledReason && (
          <p className="text-sm text-muted-foreground" data-testid="ask-disabled-reason">{disabledReason}</p>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-foreground">{error}</p>}
      <ul className="mt-6 space-y-4">
        {history.map((turn) => (
          <li key={`${turn.question}-${turn.tokens}`} className="rounded-lg border border-border p-3">
            <p className="text-sm text-muted-foreground">{turn.question}</p>
            <p className="mt-2 text-foreground" data-testid="ask-answer">{turn.answer}</p>
            <div className="text-foreground">
              <EvidenceChips
                sources={sourceChips(turn.ev.map((chip) => chip.id), titles, order)}
                onOpen={(id) => onOpen(id, turn.ev.find((chip) => chip.id === id)?.quote ?? null)}
              />
            </div>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">{formatCost(turn.dollars)} · {turn.tokens.toLocaleString()} tokens</p>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default AskPanel;
