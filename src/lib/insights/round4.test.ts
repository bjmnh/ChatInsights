import { describe, expect, it } from 'vitest';
import type { NormalizedConversation } from '../conversationParser/types.ts';
import { runLocalPass } from './localPass.ts';
import type { CaseFile } from './merge.ts';
import { monthlyRecap, recapHtml, recapMarkdown, recapMonths, recapVolumeLine } from './monthlyRecap.ts';
import { clusterTopics } from './topicMap.ts';

function chat(id: string, text: string, at: string): NormalizedConversation {
  return {
    id,
    title: id,
    createdAt: at,
    sourceFormat: 'chatgpt',
    messages: [{ role: 'user', text, timestamp: at }],
  };
}

function file(partial: Partial<CaseFile> = {}): CaseFile {
  return {
    schema_version: '1.0',
    model: { provider: 'xai', id: 'grok-4.3', depth: 'deep' },
    coverage: {
      conversations: 2, planned: 2, read: 2, skipped: 0, batches: 1, failed: 0, depth: 'deep', partial: false,
      narrative: 'written', viaProxy: false, dateRange: { first: null, last: null },
      topics: [{ c: 'c1', topic: 'rent' }, { c: 'c2', topic: 'launch' }],
    },
    subject: {},
    people: [{ id: 'p1', name: 'Dana', relationship: 'sister', mentions: 1, v: 'Dana', conf: 0.5, ev: ['c1'], src: 'ai', first: '2025-02-01', last: '2025-02-01', quote: 'my sister Dana' }],
    places: [],
    orgs: [],
    timeline: [],
    projects: [{ v: 'Northwind launch', conf: 0.4, ev: ['c2'], src: 'ai', first: '2025-06-01', last: '2025-06-01', quote: null }],
    routines: { hours: [], weekdays: [], peakHours: [], lateNightShare: 0, longestStreak: 0 },
    interests: [{ v: 'rent budget', conf: 0.4, ev: ['c1'], src: 'ai', first: '2025-02-01', last: null, quote: null }],
    beliefs: [],
    worries: [{ v: 'launch deadline', conf: 0.4, ev: ['c2'], src: 'ai', first: '2025-06-01', last: null, quote: 'launch deadline' }],
    health: [],
    money: [],
    decisions: [{ v: 'keep renting', question: 'Rent or buy?', conf: 0.5, ev: ['c1'], src: 'ai', first: '2025-02-01', last: null, quote: 'keep renting', reversed: null }],
    open_loops: [],
    contradictions: [],
    exposure: { emails: [], phones: [], cardLike: 0, urls: 0, keyLike: 0, ev: [] },
    style: { wordsPerMessage: 10, vocabulary: 0.5, questionShare: 0.1, swearCount: 0, topPhrases: [], userMessages: 2, userWords: 20 },
    usage: { providers: [], byMonth: [{ month: '2025-02', count: 1 }, { month: '2025-06', count: 1 }], longest: [] },
    notable: [{ id: 'c1', title: 'Rent note', score: 1, reasons: [], modelRead: true }],
    narrative: { cover: 'A cover.', blurbs: {}, ev: [], codename: 'Second Draft', codename_reason: 'A name.', archetype: 'A reader' },
    cardStatus: {} as CaseFile['cardStatus'],
    ...partial,
  };
}

describe('style by month', () => {
  it('tracks words, questions, exclamations, and hedges for each month', () => {
    const report = runLocalPass([
      chat('c1', 'Maybe we should keep renting?', '2025-02-02T00:00:00.000Z'),
      chat('c2', 'Ship it now!', '2025-06-02T00:00:00.000Z'),
    ]);
    expect(report.styleByMonth?.map((row) => row.month)).toEqual(['2025-02', '2025-06']);
    expect(report.styleByMonth?.[0].questionShare).toBe(1);
    expect(report.styleByMonth?.[0].hedgeShare).toBe(1);
    expect(report.styleByMonth?.[1].exclaimShare).toBe(1);
    expect(report.usage.messagesByMonth).toEqual([{ month: '2025-02', count: 1 }, { month: '2025-06', count: 1 }]);
    const one = runLocalPass([chat('c1', 'Hello there.', '2025-02-02T00:00:00.000Z')]);
    expect(one.styleByMonth).toHaveLength(1);
  });
});

describe('monthly recap', () => {
  it('keeps only that month and downloads without a key or a raw chat', () => {
    const base = file();
    expect(recapMonths(base)).toEqual(['2025-02', '2025-06']);
    const february = monthlyRecap(base, '2025-02');
    expect(february.people.map((row) => row.label)).toEqual(['Dana']);
    expect(february.projects).toEqual([]);
    expect(february.decisions[0].ev).toEqual(['c1']);
    const markdown = recapMarkdown(base, february);
    expect(markdown).toContain('Dana');
    expect(markdown).toContain('Rent note');
    expect(markdown).toContain('[^1]');
    expect(markdown).not.toMatch(/sk-|apiKey|USER:/);
    expect(recapHtml(base, february)).not.toContain('sk-');
    expect(recapVolumeLine(1, 1)).toBe('1 conversation · 1 message you sent.');
    expect(recapVolumeLine(2, 3)).toBe('2 conversations · 3 messages you sent.');
  });
});

describe('topic map', () => {
  it('clusters shared words and keeps a small file readable', () => {
    const clusters = clusterTopics(file());
    const rent = clusters.find((cluster) => cluster.items.some((item) => item.label === 'rent'));
    const launch = clusters.find((cluster) => cluster.items.some((item) => item.label === 'launch'));
    expect(rent?.items.some((item) => item.label === 'rent budget')).toBe(true);
    expect(launch?.items.some((item) => item.label === 'Northwind launch')).toBe(true);
    expect(rent?.id).not.toBe(launch?.id);
    expect(clusters.every((cluster) => Number.isFinite(cluster.x) && Number.isFinite(cluster.y))).toBe(true);
    expect(clusters.length).toBeGreaterThan(1);
  });
});
