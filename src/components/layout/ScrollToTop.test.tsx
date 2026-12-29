/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Link } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ScrollToTop from './ScrollToTop';

describe('ScrollToTop', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('scrolls to the top when the path changes without a hash', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <Link to="/privacy">Privacy</Link>
      </MemoryRouter>,
    );
    scrollTo.mockClear();
    screen.getByRole('link', { name: 'Privacy' }).click();
    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalled();
    });
  });

  it('honors a hash target with the header offset', () => {
    const node = document.createElement('section');
    node.id = 'how';
    document.body.appendChild(node);
    vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({
      top: 180, bottom: 220, left: 0, right: 0, width: 0, height: 40, x: 0, y: 180, toJSON: () => ({}),
    });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    render(
      <MemoryRouter initialEntries={['/#how']}>
        <ScrollToTop />
      </MemoryRouter>,
    );
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
    node.remove();
  });
});
