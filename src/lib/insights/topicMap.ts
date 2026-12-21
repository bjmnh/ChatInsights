import type { CaseFile } from './merge.ts';

export interface TopicItem {
  id: string;
  label: string;
  kind: string;
  ev: string[];
  quote: string | null;
}

export interface TopicCluster {
  id: string;
  label: string;
  items: TopicItem[];
  x: number;
  y: number;
}

const STOP = new Set(['the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'from', 'about', 'have', 'what', 'when', 'because', 'keep', 'should']);

function tokens(label: string): string[] {
  return label.toLowerCase().match(/[a-z0-9']+/g)?.filter((word) => word.length > 2 && !STOP.has(word)) ?? [];
}

function jaccard(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const left = new Set(a);
  const right = new Set(b);
  let shared = 0;
  for (const word of left) if (right.has(word)) shared += 1;
  return shared / (left.size + right.size - shared);
}

function sharesChat(a: TopicItem, b: TopicItem): boolean {
  return a.ev.some((id) => b.ev.includes(id));
}

export function topicItems(file: CaseFile): TopicItem[] {
  const items: TopicItem[] = [];
  const add = (kind: string, label: string, ev: string[] | undefined, quote: string | null) => {
    const clean = label.trim();
    if (!clean) return;
    items.push({ id: `${kind}:${clean.toLowerCase()}`, label: clean, kind, ev: ev ?? [], quote });
  };
  for (const topic of file.coverage.topics ?? []) add('topic', topic.topic, [topic.c], null);
  for (const person of file.people) add('person', person.name, person.ev, person.quote);
  for (const project of file.projects) add('project', project.v, project.ev, project.quote);
  for (const interest of file.interests) add('interest', interest.v, interest.ev, interest.quote);
  for (const worry of file.worries) add('worry', worry.v, worry.ev, worry.quote);
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  }).slice(0, 80);
}

/** Deterministic clusters from shared words and shared chats. No model call. */
export function clusterTopics(file: CaseFile): TopicCluster[] {
  const items = topicItems(file);
  const parent = items.map((_, index) => index);
  const find = (index: number): number => (parent[index] === index ? index : (parent[index] = find(parent[index])));
  const words = items.map((item) => tokens(item.label));
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const close = jaccard(words[i], words[j]) >= 0.34 || (sharesChat(items[i], items[j]) && jaccard(words[i], words[j]) >= 0.15);
      if (!close) continue;
      const a = find(i);
      const b = find(j);
      if (a !== b) parent[b] = a;
    }
  }
  const groups = new Map<number, TopicItem[]>();
  items.forEach((item, index) => {
    const root = find(index);
    const list = groups.get(root) ?? [];
    list.push(item);
    groups.set(root, list);
  });
  const clusters = [...groups.values()].map((group, index) => {
    const counts = new Map<string, number>();
    for (const item of group) {
      for (const word of tokens(item.label)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    const shared = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const label = group.length === 1 || !shared || shared[1] < 2 ? group[0].label : shared[0];
    return { id: `c${index}`, label, items: group, x: 0, y: 0 };
  }).sort((a, b) => b.items.length - a.items.length || a.label.localeCompare(b.label));
  return layoutClusters(clusters);
}

export function layoutClusters(clusters: TopicCluster[]): TopicCluster[] {
  const count = Math.max(clusters.length, 1);
  return clusters.map((cluster, index) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const radius = count === 1 ? 0 : 150;
    return {
      ...cluster,
      x: 320 + Math.cos(angle) * radius,
      y: 210 + Math.sin(angle) * radius,
    };
  });
}
