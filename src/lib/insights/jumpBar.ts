export const JUMP_SECTION_IDS = ['cards', 'decisions', 'timelines', 'search', 'ask'] as const;

export function pickActiveJumpSection(input: {
  ids: readonly string[];
  tops: number[];
  marker: number;
  atBottom: boolean;
  viewportHeight: number;
}): string {
  const ids = input.ids;
  if (!ids.length) return '';
  if (input.atBottom) return ids[ids.length - 1] ?? ids[0];
  let current = ids[0];
  for (let index = 0; index < ids.length; index += 1) {
    if (input.tops[index] <= input.marker) current = ids[index];
  }
  const last = ids.length - 1;
  const lastTop = input.tops[last];
  if (lastTop != null && lastTop < input.viewportHeight * 0.62 && lastTop > input.marker) {
    return ids[last];
  }
  return current;
}
