import React, { useMemo, useState } from 'react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import type { CaseFile } from '../../lib/insights/merge';
import { caseChatDates, defaultSpineChoice, monthSpine, spineChoices, type SpineKind } from '../../lib/insights/timeline';

const CaseTimeline: React.FC<{
  caseFile: CaseFile;
  conversations: NormalizedConversation[];
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
}> = ({ caseFile, conversations, onOpen }) => {
  const choices = useMemo(() => spineChoices(caseFile), [caseFile]);
  const dates = useMemo(() => caseChatDates(caseFile, conversations), [caseFile, conversations]);
  const [selected, setSelected] = useState('');
  const choice = choices.find((item) => `${item.kind}:${item.label}` === selected) ?? defaultSpineChoice(caseFile, dates);
  const dots = choice ? monthSpine(caseFile, choice.kind, choice.label, dates) : [];
  const months = [...new Set(dots.map((dot) => dot.month))];
  if (!choices.length) return null;
  return (
    <section className="mb-12" data-testid="case-timeline">
      <h2 className="font-display text-3xl text-foreground">Timeline</h2>
      <p className="mt-2 text-sm text-muted-foreground">A month spine for one person, project, or worry. A dot opens the source chat.</p>
      <label className="mt-4 block text-sm text-foreground">
        Show
        <select
          className="mt-1 block max-w-full rounded-md border border-border bg-surface px-2 py-1 text-foreground"
          value={choice ? `${choice.kind}:${choice.label}` : ''}
          onChange={(event) => setSelected(event.target.value)}
        >
          {choices.map((item) => (
            <option key={`${item.kind}:${item.label}`} value={`${item.kind}:${item.label}`}>{kindLabel(item.kind)} · {item.label}</option>
          ))}
        </select>
      </label>
      {choice && (
        <p className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="rounded-sm border border-border bg-inset px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{kindLabel(choice.kind)}</span>
          <span className="font-display text-xl text-foreground">{choice.label}</span>
        </p>
      )}
      {months.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">These notes don’t have months yet.</p>
      ) : (
        <ol className="mt-6 flex gap-6 overflow-x-auto pb-2">
          {months.map((month) => (
            <li key={month} className="min-w-28">
              <p className="font-mono text-xs text-muted-foreground">{month}</p>
              <div className="mt-2 flex flex-col gap-2">
                {dots.filter((dot) => dot.month === month).map((dot) => (
                  <button
                    key={`${month}-${dot.label}`}
                    type="button"
                    className="rounded-sm border border-border px-3 py-1 text-left text-xs text-foreground"
                    onClick={() => dot.ev[0] && onOpen(dot.ev[0], dot.quote, dot.label)}
                  >
                    {dot.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

function kindLabel(kind: SpineKind): string {
  if (kind === 'person') return 'Person';
  if (kind === 'project') return 'Project';
  return 'Worry';
}

export type { SpineKind };
export default CaseTimeline;
