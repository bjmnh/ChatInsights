/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import ReceiptDrawer from './ReceiptDrawer';

const conversation: NormalizedConversation = {
  id: 'c_sister',
  title: 'Birthday trip',
  createdAt: '2024-02-11T18:04:00.000Z',
  sourceFormat: 'normalized',
  messages: [
    { role: 'user', text: 'Help me plan a weekend. My sister Dana turns 30 in May and I want to take her to Flagstaff.', timestamp: '2024-02-11T18:04:00.000Z' },
    { role: 'assistant', text: 'Flagstaff in May is a good window. Book the train early.', timestamp: '2024-02-11T18:05:00.000Z' },
  ],
};

describe('ReceiptDrawer highlight fallback', () => {
  afterEach(() => {
    cleanup();
  });

  it('highlights the cited name when the quote is empty', () => {
    render(
      <ReceiptDrawer
        conversationId="c_sister"
        quote={null}
        label="Dana"
        conversations={[conversation]}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByTestId('quote-hit').textContent).toBe('Dana');
  });

  it('highlights the cited name when the quote does not match verbatim', () => {
    render(
      <ReceiptDrawer
        conversationId="c_sister"
        quote="a sentence that is not in this chat"
        label="Dana · sister"
        conversations={[conversation]}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByTestId('quote-hit').textContent).toBe('Dana');
  });
});
