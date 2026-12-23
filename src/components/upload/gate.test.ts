import { describe, expect, it } from 'vitest';
import { dropzoneGuard } from './gate';

describe('dropzone guard', () => {
  it('leaves the picker open when no read is running', () => {
    expect(dropzoneGuard(false)).toEqual({
      locked: false,
      disabled: false,
      noClick: false,
      noDrag: false,
      noKeyboard: false,
    });
  });

  it('closes the picker while a read is in progress', () => {
    expect(dropzoneGuard(true).locked).toBe(true);
    expect(dropzoneGuard(true).disabled).toBe(true);
  });
});
