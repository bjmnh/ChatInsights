import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CaseFile } from './merge.ts';
import { canSharePngFile, paintShareCard, shareCardCopy, shareCardFileName, shareOrDownloadCard } from './shareCardPng.ts';
import { EXPORT_CHECKLIST, exportRequestMark, landingForPath, setExportRequested } from './exportChecklist.ts';

function file(): CaseFile {
  return {
    schema_version: '1.0',
    model: { provider: 'xai', id: 'grok-4.3', depth: 'deep' },
    coverage: {
      conversations: 4, planned: 4, read: 4, skipped: 0, batches: 1, failed: 0, depth: 'deep', partial: false,
      narrative: 'written', viaProxy: false, dateRange: { first: null, last: null }, topics: [],
    },
    subject: {},
    people: [{ id: 'p1', name: 'Dana', relationship: 'sister', mentions: 1, v: 'Dana', conf: 0.5, ev: ['c1'], src: 'ai', first: null, last: null, quote: 'my sister Dana' }],
    places: [],
    orgs: [],
    timeline: [],
    projects: [],
    routines: { hours: [], weekdays: [], peakHours: [], lateNightShare: 0, longestStreak: 0 },
    interests: [],
    beliefs: [],
    worries: [],
    health: [],
    money: [],
    decisions: [],
    open_loops: [],
    contradictions: [],
    exposure: { emails: ['dana@example.com'], phones: [], cardLike: 0, urls: 0, keyLike: 0, ev: ['c1'] },
    style: { wordsPerMessage: 12, vocabulary: 0.5, questionShare: 0.25, swearCount: 0, topPhrases: [], userMessages: 4, userWords: 48 },
    usage: { providers: [{ name: 'Grok', count: 4 }], byMonth: [{ month: '2025-02', count: 4 }], longest: [] },
    notable: [],
    narrative: { cover: 'A cover.', blurbs: {}, ev: [], codename: 'Second Draft', codename_reason: 'A name.', archetype: 'A reader' },
    cardStatus: {} as CaseFile['cardStatus'],
  };
}

describe('png share card', () => {
  it('paints the codename and counts, and leaves names and emails off', () => {
    const copy = shareCardCopy(file());
    const drawn: string[] = [];
    paintShareCard({
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      fillRect: () => undefined,
      strokeRect: () => undefined,
      fillText: (text) => drawn.push(text),
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      stroke: () => undefined,
    }, copy);
    const text = drawn.join('\n');
    expect(text).toContain('A reader');
    expect(text).toContain('1 person named');
    expect(text).toContain('Grok export');
    expect(text).toContain('chatinsightson.netlify.app');
    expect(text).toContain('No names, quotes, or identifiers');
    expect(text).not.toContain('Dana');
    expect(text).not.toContain('dana@example.com');
    expect(shareCardFileName(file())).toBe('Second-Draft-share.png');
  });

  it('paints the editorial paper palette and serif headline', () => {
    const fills: string[] = [];
    const fonts: string[] = [];
    paintShareCard({
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      fillRect() { fills.push(String(this.fillStyle)); },
      strokeRect: () => undefined,
      fillText: () => undefined,
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      stroke: () => undefined,
    }, shareCardCopy(file()));
    expect(fills).toContain('#F7F3EA');
    expect(fills).toContain('#FFFDF8');
    expect(fills).toContain('#8A2B2B');
    const fontCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left' as const,
      fillRect: () => undefined,
      strokeRect: () => undefined,
      fillText: () => undefined,
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      stroke: () => undefined,
    };
    const original = Object.getOwnPropertyDescriptor(fontCtx, 'font');
    Object.defineProperty(fontCtx, 'font', {
      configurable: true,
      get: () => original?.value ?? '',
      set: (value: string) => { fonts.push(value); if (original) original.value = value; },
    });
    paintShareCard(fontCtx, shareCardCopy(file()));
    expect(fonts.some((font) => font.includes('Newsreader'))).toBe(true);
    expect(fonts.some((font) => font.includes('Source Sans 3'))).toBe(true);
  });

  it('shares a png when the browser can, and downloads otherwise', async () => {
    const blob = new Blob(['png'], { type: 'image/png' });
    const shared: string[] = [];
    const downloaded: string[] = [];
    const sharing = {
      share: async (data: ShareData) => { shared.push(data.files?.[0]?.name ?? ''); },
      canShare: () => true,
    } as unknown as Navigator;
    expect(canSharePngFile(sharing)).toBe(true);
    expect(await shareOrDownloadCard(file(), { nav: sharing, render: async () => blob, download: (name) => downloaded.push(name) })).toBe('shared');
    expect(shared).toEqual(['Second-Draft-share.png']);

    const desktop = { share: undefined, canShare: undefined } as unknown as Navigator;
    expect(await shareOrDownloadCard(file(), { nav: desktop, render: async () => blob, download: (name) => downloaded.push(name) })).toBe('downloaded');
    expect(downloaded).toEqual(['Second-Draft-share.png']);
  });
});

describe('export checklist and landings', () => {
  it('remembers a requested export per provider with a timestamp', () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value); },
    };
    const mark = setExportRequested('claude', true, storage, new Date('2026-12-23T03:00:00.000Z'));
    expect(mark?.requestedAt).toBe('2026-12-23T03:00:00.000Z');
    expect(exportRequestMark('claude', storage)?.requestedAt).toBe('2026-12-23T03:00:00.000Z');
    expect(exportRequestMark('grok', storage)).toBeNull();
    setExportRequested('claude', false, storage);
    expect(exportRequestMark('claude', storage)).toBeNull();
  });

  it('maps the four provider routes and keeps the read page from uploading', () => {
    expect(EXPORT_CHECKLIST.map((item) => item.path)).toEqual(['/chatgpt', '/claude', '/gemini', '/grok']);
    expect(landingForPath('/gemini')?.name).toBe('Gemini');
    const app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8');
    for (const path of ['/chatgpt', '/claude', '/gemini', '/grok']) expect(app).toContain(`path="${path}"`);
    const read = readFileSync(new URL('../../pages/ReadPage.tsx', import.meta.url), 'utf8');
    expect(read).not.toContain('archiveExportFile');
    expect(read).not.toContain('archive-ack');
  });
});
