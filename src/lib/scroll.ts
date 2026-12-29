/** Sticky header is h-16 (4rem). Leave a little air so headings are not flush under it. */
export const HEADER_SCROLL_OFFSET_PX = 80;

export function scrollToHashTarget(
  hash: string,
  offset = HEADER_SCROLL_OFFSET_PX,
  root: Pick<Window, 'scrollTo' | 'scrollY'> & { document?: Document } = window,
): boolean {
  const id = decodeURIComponent(hash.replace(/^#/, '')).trim();
  if (!id) return false;
  const doc = root.document ?? document;
  const node = doc.getElementById(id);
  if (!node) return false;
  const top = node.getBoundingClientRect().top + root.scrollY - offset;
  root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  return true;
}

export function scrollWindowToTop(root: Pick<Window, 'scrollTo'> = window): void {
  root.scrollTo({ top: 0, left: 0, behavior: 'auto' });
}
