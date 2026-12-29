export const EMPTY_CARD_LINE = 'Nothing came up in these chats.';

export const CARD_HEADINGS = {
  fbi: { title: 'Overall read', kicker: 'Behavioral profile' },
  linguistic: { title: 'How you write', kicker: 'Language trace' },
  top5: { title: 'Standout conversations', kicker: 'Priority threads' },
  reality: { title: 'Archetype', kicker: 'Subject archetype' },
  mirror: { title: 'What stood out', kicker: 'Psychological notes' },
  pii: { title: 'Personal details shared', kicker: 'Sensitive holdings' },
  doppelganger: { title: 'Your chat persona (sketch)', kicker: 'Cover identity' },
  people: { title: 'People in your chats', kicker: 'Known associates' },
  places: { title: 'Places and organizations', kicker: 'Known locations' },
  timeline: { title: 'Your timeline', kicker: 'Chronology' },
  decisions: { title: 'Decisions', kicker: 'Decisions on file' },
  loops: { title: 'Open questions', kicker: 'Open inquiries' },
  mind: { title: 'What’s been on your mind', kicker: 'Notes from the chats' },
} as const;

export function notableScoreCopy(score: number): { label: string; meaning: string } {
  const capped = Math.max(0, Math.round(score));
  return {
    label: `${capped} of 10`,
    meaning: capped >= 8
      ? 'A high local score. This chat had several of the signals the first pass looks for.'
      : capped >= 5
        ? 'A mid-range local score. This chat had a clear signal, such as a shared identifier or a named person.'
        : 'A lower local score. This chat still stood out among the ones that were read.',
  };
}

export function notableReasonCopy(reasons: string[]): string {
  const lines: Record<string, string> = {
    identifier: 'You typed an email, phone number, or similar identifier in this chat.',
    health: 'This chat includes a health note.',
    money: 'This chat includes a spending or budget note.',
    person: 'This chat names a person.',
    intense: 'This chat has a tense or worried note.',
    long: 'This is a longer thread than most.',
    self: 'You described yourself in this chat.',
  };
  const text = reasons.map((reason) => lines[reason]).filter(Boolean).join(' ');
  return text || 'This chat stood out in the local pass.';
}
