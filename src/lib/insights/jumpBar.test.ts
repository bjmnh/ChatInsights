import { describe, expect, it } from 'vitest';
import { pickActiveJumpSection } from './jumpBar.ts';

const ids = ['cards', 'decisions', 'timelines', 'search', 'ask'] as const;

describe('jump bar active section', () => {
  it('selects Ask at the bottom of the report instead of leaving Search active', () => {
    expect(pickActiveJumpSection({
      ids,
      tops: [-800, -520, -240, 40, 280],
      marker: 112,
      atBottom: true,
      viewportHeight: 720,
    })).toBe('ask');
  });

  it('selects Ask when its heading is in view even if it cannot reach the sticky marker', () => {
    expect(pickActiveJumpSection({
      ids,
      tops: [-900, -640, -300, -40, 220],
      marker: 112,
      atBottom: false,
      viewportHeight: 720,
    })).toBe('ask');
  });

  it('keeps Search active while Ask is still below the fold', () => {
    expect(pickActiveJumpSection({
      ids,
      tops: [-1200, -900, -500, 80, 640],
      marker: 112,
      atBottom: false,
      viewportHeight: 720,
    })).toBe('search');
  });
});
