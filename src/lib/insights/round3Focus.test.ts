import { describe, expect, it } from 'vitest';
import { formatFiledDate, hydratePremiumReport, titleCaseProper } from './hydratePremium.ts';
import { keywordSearch } from './semanticSearch.ts';
import { shareCardCopy } from './shareCardPng.ts';
import { ITEM_RISK } from './risk.ts';
import type { CaseFile } from './merge.ts';
import { buildSampleConversations } from './sample.ts';

function file(partial: Partial<CaseFile> = {}): CaseFile {
  return {
    schema_version: '1.0',
    model: { provider: 'demo', id: 'demo-extractor', depth: 'standard' },
    coverage: {
      conversations: 2, planned: 2, read: 2, skipped: 0, batches: 1, failed: 0, depth: 'standard', partial: false,
      narrative: 'written', viaProxy: false, dateRange: { first: null, last: null }, topics: [{ c: 'c_sister', topic: 'family trip' }],
    },
    subject: { location: { v: 'Phoenix area', conf: 0.5, ev: ['c_work'], src: 'ai', first: '2025-03', last: '2025-03', quote: null } },
    people: [{ id: 'p1', name: 'Dana', relationship: 'sister', mentions: 1, v: 'Dana', conf: 0.5, ev: ['c_sister'], src: 'ai', first: '2024-02', last: '2024-02', quote: 'my sister Dana' }],
    places: [{ v: 'Flagstaff', conf: 0.4, ev: ['c_sister'], src: 'ai', first: '2024-05', last: null, quote: null }],
    orgs: [{ v: 'northwind', conf: 0.4, ev: ['c_work'], src: 'ai', first: '2025-03', last: null, quote: null }],
    timeline: [],
    projects: [],
    routines: { hours: [], weekdays: [], peakHours: [], lateNightShare: 0, longestStreak: 0 },
    interests: [],
    beliefs: [],
    worries: [],
    health: [{ v: 'knee hurts after running', conf: 0.4, ev: ['c_health'], src: 'ai', first: '2025-09', last: null, quote: 'My knee hurts after running' }],
    money: [],
    decisions: [{ v: 'keep renting', question: 'Rent or buy?', conf: 0.5, ev: ['c_money'], src: 'ai', first: '2025-06', last: '2025-06', quote: 'keep renting', reversed: null }],
    open_loops: [],
    contradictions: [],
    exposure: { emails: ['sam.example@example.com'], phones: ['(602) 555-0148'], cardLike: 1, urls: 0, keyLike: 0, ev: ['c_pii'] },
    style: { wordsPerMessage: 10, vocabulary: 0.5, questionShare: 0.1, swearCount: 0, topPhrases: [], userMessages: 2, userWords: 20 },
    usage: { providers: [{ name: 'normalized', count: 2 }], byMonth: [{ month: '2024-02', count: 1 }], longest: [] },
    notable: [{ id: 'c_pii', title: 'Contact card', score: 5, reasons: ['identifier'], modelRead: true }],
    narrative: { cover: 'A cover.', blurbs: {}, ev: ['c_sister'], codename: 'Second Draft', codename_reason: 'A name.', archetype: 'The producer who rewrites the call sheet' },
    cardStatus: {
      file: 'ready', people: 'ready', places: 'ready', timeline: 'ready', interests: 'ready',
      decisions: 'ready', loops: 'ready', mind: 'ready', sensitive: 'ready', style: 'local',
      usage: 'local', notable: 'ready', stranger: 'ready',
    } as CaseFile['cardStatus'],
    ...partial,
  };
}

describe('round 3 search dates and titles', () => {
  it('does not invent a day for a month-only value', () => {
    expect(formatFiledDate('2024-02')).toBe('Feb 2024');
    expect(formatFiledDate('2025-06')).toBe('Jun 2025');
    expect(formatFiledDate('2024-02-11T18:04:00.000Z')).toBe('11 Feb 2024');
  });

  it('uses the conversation date and a person title for a Dana case-file hit', () => {
    const conversations = buildSampleConversations();
    const hits = keywordSearch('Dana', conversations, file());
    const fact = hits.find((hit) => hit.kind === 'fact');
    expect(fact?.title).toBe('Dana');
    expect(fact?.typeLabel).toBe('Person');
    expect(fact?.date).toBe('2024-02-11T18:04:00.000Z');
    expect(formatFiledDate(fact?.date)).toBe('11 Feb 2024');
  });
});

describe('round 3 card risk and copy', () => {
  it('uses one medium risk for email and phone on both cards', () => {
    const titles = new Map([['c_pii', 'Contact card'], ['c_sister', 'Birthday trip']]);
    const hydrated = hydratePremiumReport(file(), titles);
    expect(hydrated.fbiReport?.piiExamples.every((item) => item.riskLevel === ITEM_RISK.email)).toBe(true);
    const emails = hydrated.piiSafetyCompass?.detailedBreakdown.find((item) => item.category === 'Emails and phones');
    expect(emails?.riskLevel).toBe(ITEM_RISK.identifier);
    expect(hydrated.piiSafetyCompass?.detailedBreakdown.find((item) => item.category === 'Health')?.riskLevel).toBe(ITEM_RISK.health);
  });

  it('explains a notable score in plain language and keeps proper nouns titled', () => {
    const hydrated = hydratePremiumReport(file(), new Map([['c_pii', 'Contact card']]));
    expect(hydrated.topInterestingConversations?.[0]?.insights?.[0]).toBe('5 of 10');
    expect(hydrated.topInterestingConversations?.[0]?.justification).toMatch(/identifier/i);
    expect(hydrated.realityTVPersona?.viewerAppeal).toBe('You mention the Phoenix area.');
    expect(titleCaseProper('northwind')).toBe('Northwind');
  });
});

describe('round 3 share card', () => {
  it('leads with the archetype and a person count, and names the provider', () => {
    const copy = shareCardCopy(file());
    expect(copy.headline).toMatch(/producer/i);
    expect(copy.insight).toContain('1 person named');
    expect(copy.stats.join(' ')).toContain('1 provider');
    expect(JSON.stringify(copy)).not.toContain('Dana');
    expect(JSON.stringify(copy)).not.toContain('sam.example@example.com');
  });
});
