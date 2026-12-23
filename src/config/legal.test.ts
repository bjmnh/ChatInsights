import { describe, expect, it } from 'vitest';
import { LEGAL_LAST_UPDATED } from './legal';

describe('legal pages', () => {
  it('shows today’s last-updated date', () => {
    expect(LEGAL_LAST_UPDATED).toBe('December 23, 2026');
  });
});
