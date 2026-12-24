export const ASK_PLACEHOLDER = 'e.g. What did I decide about the Flagstaff trip?';

export const ASK_SAMPLE_REASON = 'Sample report — load your own export with a Gemini or Grok key to ask questions';
export const ASK_KEY_REASON = 'Add a Gemini or Grok key to ask questions';
export const ASK_EMPTY_REASON = 'Enter a question to ask';

export function askDisabledReason(input: {
  sample?: boolean;
  canAsk: boolean;
  question: string;
  busy?: boolean;
}): string | null {
  if (input.busy) return null;
  if (input.sample) return ASK_SAMPLE_REASON;
  if (!input.canAsk) return ASK_KEY_REASON;
  if (!input.question.trim()) return ASK_EMPTY_REASON;
  return null;
}
