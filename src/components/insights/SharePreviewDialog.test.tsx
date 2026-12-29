/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SharePreviewDialog } from './SharePreviewDialog';
import type { CaseFile } from '../../lib/insights/merge';

vi.mock('../../lib/insights/shareCardPng', async () => {
  const actual = await vi.importActual<typeof import('../../lib/insights/shareCardPng')>('../../lib/insights/shareCardPng');
  return {
    ...actual,
    renderShareCardPng: async () => new Blob(['png'], { type: 'image/png' }),
  };
});

function file(): CaseFile {
  return {
    schema_version: '1.0',
    model: { provider: 'demo', id: 'demo-extractor', depth: 'standard' },
    coverage: {
      conversations: 1, planned: 1, read: 1, skipped: 0, batches: 1, failed: 0, depth: 'standard', partial: false,
      narrative: 'written', viaProxy: false, dateRange: { first: null, last: null }, topics: [],
    },
    subject: {},
    people: [],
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
    exposure: { emails: [], phones: [], cardLike: 0, urls: 0, keyLike: 0, ev: [] },
    style: { wordsPerMessage: 8, vocabulary: 0.4, questionShare: 0.2, swearCount: 0, topPhrases: [], userMessages: 1, userWords: 8 },
    usage: { providers: [{ name: 'Grok', count: 1 }], byMonth: [], longest: [] },
    notable: [],
    narrative: { cover: 'A cover.', blurbs: {}, ev: [], codename: 'Second Draft', codename_reason: 'A name.', archetype: 'A reader' },
    cardStatus: {} as CaseFile['cardStatus'],
  };
}

describe('share preview dialog', () => {
  afterEach(() => cleanup());

  it('opens a preview with download, and hides share and copy when the browser cannot do them', async () => {
    render(<SharePreviewDialog file={file()} open onOpenChange={() => undefined} />);
    expect(await screen.findByTestId('share-preview')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download PNG' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy image' })).toBeNull();
  });
});
