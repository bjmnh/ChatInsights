import React, { useMemo, useState } from 'react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import { sourceChips } from '../../lib/insights/hydratePremium';
import type { CaseFile } from '../../lib/insights/merge';
import { monthlyRecap, recapHtml, recapMarkdown, recapMonths, type RecapFact } from '../../lib/insights/monthlyRecap';
import { EvidenceChips } from '../reports/reportPolish';

function download(filename: string, mime: string, text: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function FactList({
  title,
  rows,
  titles,
  order,
  onOpen,
}: {
  title: string;
  rows: RecapFact[];
  titles: Map<string, string>;
  order: Map<string, number>;
  onOpen: (id: string, quote: string | null) => void;
}) {
  if (!rows.length) return null;
  return (
    <div className="mt-5">
      <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-amber-200">{title}</h3>
      <ul className="mt-2 space-y-3">
        {rows.map((row) => (
          <li key={`${title}-${row.label}`} className="text-sm text-amber-50">
            {row.label}{row.detail ? ` · ${row.detail}` : ''}
            <span className="text-amber-200">
              <EvidenceChips sources={sourceChips(row.ev, titles, order)} onOpen={(id) => onOpen(id, row.quote)} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const MonthlyRecap: React.FC<{
  caseFile: CaseFile;
  conversations: NormalizedConversation[];
  onOpen: (id: string, quote: string | null) => void;
}> = ({ caseFile, conversations, onOpen }) => {
  const months = useMemo(() => recapMonths(caseFile), [caseFile]);
  const [month, setMonth] = useState(months[months.length - 1] ?? '');
  const titles = useMemo(() => {
    const map = new Map(conversations.map((conversation) => [conversation.id, conversation.title]));
    for (const item of caseFile.notable) if (item.title && !map.has(item.id)) map.set(item.id, item.title);
    return map;
  }, [conversations, caseFile.notable]);
  const order = useMemo(() => new Map(conversations.map((conversation, index) => [conversation.id, index])), [conversations]);
  if (!months.length) return null;
  const chosen = months.includes(month) ? month : months[months.length - 1];
  const recap = monthlyRecap(caseFile, chosen);
  return (
    <section className="mb-12 rounded-xl border border-amber-500/30 bg-slate-900/50 p-5" data-testid="monthly-recap">
      <h2 className="font-display text-3xl text-white">Monthly recap</h2>
      <p className="mt-2 text-sm text-gray-300">Built from this case file. No extra model call.</p>
      <label className="mt-4 block text-sm text-gray-200">
        Month
        <select className="mt-1 block rounded-md border border-white/20 bg-black/40 px-2 py-1 text-white" value={chosen} onChange={(event) => setMonth(event.target.value)}>
          {months.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <p className="mt-3 text-sm text-gray-200">{recap.conversations} conversations{recap.messages != null ? ` · ${recap.messages} messages you sent` : ''}.</p>
      <FactList title="Topics" rows={recap.topics} titles={titles} order={order} onOpen={onOpen} />
      <FactList title="People" rows={recap.people} titles={titles} order={order} onOpen={onOpen} />
      <FactList title="Projects" rows={recap.projects} titles={titles} order={order} onOpen={onOpen} />
      <FactList title="Decisions" rows={recap.decisions} titles={titles} order={order} onOpen={onOpen} />
      <FactList title="Worries" rows={recap.worries} titles={titles} order={order} onOpen={onOpen} />
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white" onClick={() => download(`${chosen}-recap.md`, 'text/markdown', recapMarkdown(caseFile, recap))}>Download monthly recap</button>
        <button type="button" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white" onClick={() => download(`${chosen}-recap.html`, 'text/html', recapHtml(caseFile, recap))}>Download HTML</button>
      </div>
    </section>
  );
};

export default MonthlyRecap;
