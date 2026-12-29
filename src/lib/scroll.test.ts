/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { HEADER_SCROLL_OFFSET_PX, scrollToHashTarget, scrollWindowToTop } from './scroll';

describe('scroll helpers', () => {
  it('scrolls to a hash target with the sticky-header offset', () => {
    const node = document.createElement('h2');
    node.id = 'how';
    document.body.appendChild(node);
    vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({
      top: 200, bottom: 240, left: 0, right: 0, width: 0, height: 40, x: 0, y: 200, toJSON: () => ({}),
    });
    const scrollTo = vi.fn();
    expect(scrollToHashTarget('#how', HEADER_SCROLL_OFFSET_PX, { scrollTo, scrollY: 40, document })).toBe(true);
    expect(scrollTo).toHaveBeenCalledWith({ top: 160, behavior: 'smooth' });
    node.remove();
  });

  it('scrolls the window to the top on a plain route change', () => {
    const scrollTo = vi.fn();
    scrollWindowToTop({ scrollTo });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
  });
});
