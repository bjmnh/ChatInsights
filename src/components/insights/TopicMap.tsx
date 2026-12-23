import React, { useMemo, useState } from 'react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import { sourceChips } from '../../lib/insights/hydratePremium';
import type { CaseFile } from '../../lib/insights/merge';
import { clusterTopics } from '../../lib/insights/topicMap';
import { EvidenceChips } from '../reports/reportPolish';

const TopicMap: React.FC<{
  caseFile: CaseFile;
  conversations: NormalizedConversation[];
  onOpen: (id: string, quote: string | null) => void;
}> = ({ caseFile, conversations, onOpen }) => {
  const clusters = useMemo(() => clusterTopics(caseFile), [caseFile]);
  const [selected, setSelected] = useState(clusters[0]?.id ?? '');
  const titles = useMemo(() => {
    const map = new Map(conversations.map((conversation) => [conversation.id, conversation.title]));
    for (const item of caseFile.notable) if (item.title && !map.has(item.id)) map.set(item.id, item.title);
    return map;
  }, [conversations, caseFile.notable]);
  const order = useMemo(() => new Map(conversations.map((conversation, index) => [conversation.id, index])), [conversations]);
  const active = clusters.find((cluster) => cluster.id === selected) ?? clusters[0];
  if (!clusters.length) return null;
  return (
    <section className="mb-12" data-testid="topic-map">
      <h2 className="font-display text-3xl text-foreground">Topic map</h2>
      <p className="mt-2 text-sm text-muted-foreground">Clusters from the case file, grouped by shared words and shared chats. Nothing is sent to a model.</p>
      <svg viewBox="0 0 640 420" className="mt-4 w-full rounded border border-border bg-inset" role="img" aria-label="Topic clusters">
        {clusters.map((cluster) => (
          <g key={cluster.id} className="cursor-pointer" onClick={() => setSelected(cluster.id)}>
            <circle cx={cluster.x} cy={cluster.y} r={18 + Math.min(22, cluster.items.length * 3)} fill={cluster.id === active?.id ? '#8A2B2B' : '#F3DFA2'} stroke="#1E1A16" strokeWidth="1" />
            <text x={cluster.x} y={cluster.y + 4} textAnchor="middle" fill={cluster.id === active?.id ? '#FFFDF8' : '#1E1A16'} fontSize="11">{cluster.items.length}</text>
            <text x={cluster.x} y={cluster.y + 42} textAnchor="middle" fill="#1E1A16" fontSize="12">{cluster.label.slice(0, 18)}</text>
          </g>
        ))}
      </svg>
      {active && (
        <div className="mt-4 rounded border border-border p-4">
          <h3 className="text-lg text-foreground">{active.label} · {active.items.length} {active.items.length === 1 ? 'item' : 'items'}</h3>
          <ul className="mt-3 space-y-3">
            {active.items.map((item) => (
              <li key={item.id} className="text-sm text-foreground">
                <button type="button" className="flex flex-wrap items-baseline gap-2 text-left" onClick={() => setSelected(active.id)}>
                  <span className="rounded-sm border border-border bg-inset px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{item.kind}</span>
                  <span className="text-base text-foreground">{item.label}</span>
                </button>
                <span className="text-foreground">
                  <EvidenceChips sources={sourceChips(item.ev, titles, order)} onOpen={(id) => onOpen(id, item.quote)} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default TopicMap;
