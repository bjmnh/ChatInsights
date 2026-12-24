/**
 * @vitest-environment jsdom
 */
import type { ReactElement } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { describe, expect, it, vi } from 'vitest';
import ExportDropzone from './ExportDropzone';
import { dropzoneGuard } from './gate';

function renderDropzone(node: ReactElement) {
  return render(<MemoryRouter>{node}</MemoryRouter>);
}

function Harness({ onDrop }: { onDrop: (names: string[]) => void }) {
  const guard = dropzoneGuard(false);
  const dropzone = useDropzone({
    multiple: true,
    disabled: guard.disabled,
    noClick: guard.noClick,
    noDrag: guard.noDrag,
    noKeyboard: guard.noKeyboard,
    onDrop: (files) => onDrop(files.map((file) => file.name)),
  });
  return (
    <ExportDropzone
      isDragActive={dropzone.isDragActive}
      stage="idle"
      locked={guard.locked}
      error={null}
      onRetry={null}
      rootProps={dropzone.getRootProps()}
      inputProps={dropzone.getInputProps()}
    />
  );
}

function fileList(file: File): FileList {
  const list = {
    0: file,
    length: 1,
    item: (index: number) => (index === 0 ? file : null),
  };
  return list as unknown as FileList;
}

describe('browser-only export picker', () => {
  it('accepts a file without a storage acknowledgment', async () => {
    const seen: string[][] = [];
    renderDropzone(<Harness onDrop={(names) => seen.push(names)} />);
    const input = screen.getByTestId('export-file-input') as HTMLInputElement;
    expect(input.disabled).toBe(false);
    const file = new File(['{"messages":[]}'], 'chat.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { configurable: true, value: fileList(file) });
    fireEvent.change(input);
    await waitFor(() => expect(seen).toEqual([['chat.json']]));
  });

  it('keeps a failed read on the page and retries from the button', () => {
    const retry = vi.fn();
    renderDropzone(
      <ExportDropzone
        isDragActive={false}
        stage="idle"
        locked={false}
        error="Could not read that export."
        onRetry={retry}
        rootProps={{}}
        inputProps={{}}
      />,
    );
    expect(screen.getByTestId('upload-error').textContent).toMatch(/Could not read that export/);
    fireEvent.click(screen.getByTestId('upload-retry'));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
