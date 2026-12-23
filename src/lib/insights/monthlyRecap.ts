import { formatFiledDate, publicSubjectName } from './hydratePremium.ts';
import type { CaseFile, Cited } from './merge.ts';

export interface RecapFact {
  label: string;
  detail: string;
  ev: string[];
  quote: string | null;
}

export interface MonthlyRecap {
  month: string;
  conversations: number;
  messages: number | null;
  topics: RecapFact[];
  people: RecapFact[];
  projects: RecapFact[];
  decisions: RecapFact[];
  worries: RecapFact[];
  facts: RecapFact[];
}

function monthOf(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.match(/\d{4}-\d{2}/);
  return match ? match[0] : null;
}

function touchesMonth(item: { first?: string | null; last?: string | null }, month: string): boolean {
  return monthOf(item.first) === month || monthOf(item.last) === month;
}

function fact(label: string, detail: string, ev: string[] | undefined, quote: string | null): RecapFact {
  return { label, detail, ev: ev ?? [], quote };
}

export function recapMonths(file: CaseFile): string[] {
  const months = new Set<string>();
  for (const row of file.usage?.byMonth ?? []) months.add(row.month);
  for (const row of file.styleByMonth ?? []) months.add(row.month);
  const dated: Array<{ first?: string | null; last?: string | null }> = [
    ...file.people, ...file.projects, ...file.decisions, ...file.worries, ...file.interests, ...file.open_loops,
  ];
  for (const item of dated) {
    const first = monthOf(item.first);
    const last = monthOf(item.last);
    if (first) months.add(first);
    if (last) months.add(last);
  }
  return [...months].filter((month) => /^\d{4}-\d{2}$/.test(month)).sort();
}

export function monthlyRecap(file: CaseFile, month: string): MonthlyRecap {
  const conversations = file.usage?.byMonth?.find((row) => row.month === month)?.count ?? 0;
  const messages = file.usage?.messagesByMonth?.find((row) => row.month === month)?.count ?? null;
  const people = file.people.filter((item) => touchesMonth(item, month)).map((item) => fact(item.name, item.relationship ?? '', item.ev, item.quote));
  const projects = file.projects.filter((item) => touchesMonth(item, month)).map((item) => fact(item.v, '', item.ev, item.quote));
  const decisions = file.decisions.filter((item) => touchesMonth(item, month) || monthOf(item.reversed?.date) === month).map((item) => fact(item.question || item.v, item.v, item.ev, item.quote));
  const worries = file.worries.filter((item) => touchesMonth(item, month)).map((item) => fact(item.v, '', item.ev, item.quote));
  const citedIds = new Set([...people, ...projects, ...decisions, ...worries].flatMap((item) => item.ev));
  const topics = (file.coverage.topics ?? [])
    .filter((topic) => citedIds.has(topic.c) || recapMonths(file).length === 1)
    .map((topic) => fact(topic.topic, '', [topic.c], null));
  const facts = [...people, ...projects, ...decisions, ...worries].filter((item) => item.quote);
  return { month, conversations, messages, topics, people, projects, decisions, worries, facts };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

export function recapVolumeLine(conversations: number, messages: number | null): string {
  const chats = `${conversations} conversation${conversations === 1 ? '' : 's'}`;
  if (messages == null) return `${chats}.`;
  return `${chats} · ${messages} message${messages === 1 ? '' : 's'} you sent.`;
}

export function recapMarkdown(file: CaseFile, recap: MonthlyRecap): string {
  const titles = new Map((file.notable ?? []).map((item) => [item.id, item.title]));
  const used = new Map<string, number>();
  const mark = (ev: string[]) => {
    const marks: number[] = [];
    for (const id of ev) {
      if (!titles.has(id) && !file.coverage.topics.some((topic) => topic.c === id)) continue;
      if (!used.has(id)) used.set(id, used.size + 1);
      marks.push(used.get(id)!);
    }
    return marks.length ? ` ${[...new Set(marks)].map((n) => `[^${n}]`).join(' ')}` : '';
  };
  const lines = [`# ${publicSubjectName(file)} · ${recap.month}`, '', recapVolumeLine(recap.conversations, recap.messages), ''];
  const sections: Array<[string, RecapFact[]]> = [
    ['Topics', recap.topics],
    ['People', recap.people],
    ['Projects', recap.projects],
    ['Decisions', recap.decisions],
    ['Worries', recap.worries],
  ];
  for (const [title, rows] of sections) {
    if (!rows.length) continue;
    lines.push(`## ${title}`, '');
    for (const row of rows) lines.push(`- ${row.label}${row.detail ? ` · ${row.detail}` : ''}${mark(row.ev)}`);
    lines.push('');
  }
  if (used.size) {
    lines.push('## Sources', '');
    for (const [id, n] of [...used.entries()].sort((a, b) => a[1] - b[1])) {
      const cited = [...file.people, ...file.projects, ...file.worries, ...file.decisions].find((item) => item.ev?.includes(id)) as Cited | undefined;
      const date = formatFiledDate(cited?.last || cited?.first || null);
      lines.push(`[^${n}]: ${titles.get(id) || 'Source chat'}${date ? ` · ${date}` : ''}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function recapHtml(file: CaseFile, recap: MonthlyRecap): string {
  const body = recapMarkdown(file, recap)
    .split('\n')
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('\n');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(publicSubjectName(file))} ${escapeHtml(recap.month)}</title></head><body style="font-family:'Source Sans 3',system-ui,sans-serif;background:#F7F3EA;color:#1E1A16;line-height:1.62;padding:32px;">${body}</body></html>`;
}
