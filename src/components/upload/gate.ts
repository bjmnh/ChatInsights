export interface DropzoneGuard {
  locked: boolean;
  disabled: boolean;
  noClick: boolean;
  noDrag: boolean;
  noKeyboard: boolean;
}

export function dropzoneGuard(busy: boolean): DropzoneGuard {
  return {
    locked: busy,
    disabled: busy,
    noClick: busy,
    noDrag: busy,
    noKeyboard: busy,
  };
}

export function clearFileInput(input: HTMLInputElement | null): void {
  if (input) input.value = '';
}
