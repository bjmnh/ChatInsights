import { describe, expect, it } from 'vitest';
import { ASK_EMPTY_REASON, ASK_KEY_REASON, ASK_SAMPLE_REASON, askDisabledReason } from './askPanelState.ts';

describe('ask panel helper state', () => {
  it('explains why Ask is disabled on a sample, without a key, or with an empty question', () => {
    expect(askDisabledReason({ sample: true, canAsk: false, question: '' })).toBe(ASK_SAMPLE_REASON);
    expect(askDisabledReason({ sample: false, canAsk: false, question: 'What happened?' })).toBe(ASK_KEY_REASON);
    expect(askDisabledReason({ sample: false, canAsk: true, question: '   ' })).toBe(ASK_EMPTY_REASON);
    expect(askDisabledReason({ sample: false, canAsk: true, question: 'What did I decide about Flagstaff?' })).toBeNull();
  });
});
