import React, { useMemo } from 'react';
import type { CaseFile } from '../../lib/insights/merge';
import { loopGraph } from '../../lib/insights/timeline';

const FILL = { open: '#F3DFA2', recurring: '#8A2B2B', resolved: '#6B6258' };

function kindLabel(kind: 'loop' | 'worry' | 'project'): string {
  if (kind === 'loop') return 'OPEN QUESTION';
  if (kind === 'worry') return 'WORRY';
  return 'PROJECT';
}

function clipLabel(label: string): string {
  return label.length > 42 ? `${label.slice(0, 40).trim()}…` : label;
}

const LoopGraph: React.FC<{
  caseFile: CaseFile;
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
}> = ({ caseFile, onOpen }) => {
  const graph = useMemo(() => loopGraph(caseFile), [caseFile]);
  if (!graph.nodes.length) return null;
  const compact = graph.nodes.length <= 3;
  const rows = new Map<string, number>();
  const placed = graph.nodes.map((node) => {
    const key = node.month;
    const row = rows.get(key) ?? 0;
    rows.set(key, row + 1);
    const column = Math.max(0, graph.months.indexOf(node.month));
    return { node, x: 80 + column * 180, y: (compact ? 44 : 56) + row * (compact ? 56 : 68) };
  });
  const longest = Math.max(...placed.map(({ node }) => node.label.length), 12);
  const width = Math.max(480, 160 + longest * 7, graph.months.length * 220);
  const height = (compact ? 28 : 88) + Math.max(...placed.map((item) => item.y));
  return (
    <section className="mb-12" data-testid="loop-graph">
      <h2 className="font-display text-3xl text-foreground">Open loops</h2>
      <p className="mt-2 text-sm text-muted-foreground">Worries, unfinished projects, and open questions.</p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground" data-testid="loop-legend">
        <li className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: FILL.open }} aria-hidden />
          Still open
        </li>
        <li className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: FILL.recurring }} aria-hidden />
          Recurring across months
        </li>
        <li className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: FILL.resolved }} aria-hidden />
          Decided
        </li>
      </ul>
      <div className={`mt-4 overflow-x-auto rounded-sm border border-border bg-surface ${compact ? 'p-1' : 'p-2'}`}>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="h-auto max-w-full" role="img" aria-label="Open loops across months">
        {graph.months.map((month, index) => (
          <text key={month} x={80 + index * 180} y={24} fill="#6B6258" fontSize="12" fontFamily="IBM Plex Mono, ui-monospace, monospace">{month}</text>
        ))}
        {placed.map(({ node, x, y }) => (
          <g key={node.id} onClick={() => node.ev[0] && onOpen(node.ev[0], node.quote, node.label)} className="cursor-pointer">
            <circle cx={x} cy={y} r={16} fill={FILL[node.status]} stroke="#1E1A16" strokeWidth="1" />
            <text x={x + 22} y={y - 6} fill="#6B6258" fontSize="9" fontFamily="IBM Plex Mono, ui-monospace, monospace" letterSpacing="1.2">{kindLabel(node.kind)}</text>
            <text x={x + 22} y={y + 10} fill="#1E1A16" fontSize="12" fontFamily="Source Sans 3, system-ui, sans-serif">{clipLabel(node.label)}</text>
          </g>
        ))}
      </svg>
      </div>
    </section>
  );
};

export default LoopGraph;
