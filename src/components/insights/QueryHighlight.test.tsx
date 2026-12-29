/**
 * @vitest-environment jsdom
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { QueryHighlight } from './QueryHighlight';

describe('query highlight', () => {
  afterEach(() => cleanup());

  it('wraps the matched term in mark', () => {
    const { container } = render(<p><QueryHighlight text="My sister Dana turns 30" query="Dana" /></p>);
    const mark = container.querySelector('mark');
    expect(mark?.textContent).toBe('Dana');
  });
});
