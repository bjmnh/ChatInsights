import React, { useEffect, useRef, type MutableRefObject, type Ref } from 'react';
import { Link } from 'react-router-dom';
import type { DropzoneInputProps, DropzoneRootProps } from 'react-dropzone';
import { FileArchive, FileJson, Upload } from 'lucide-react';
import { clearFileInput } from './gate';

const stages = [
  { id: 'storing', label: 'Opening the file' },
  { id: 'reading', label: 'Opening the file' },
  { id: 'parsing', label: 'Reading the export' },
  { id: 'counting', label: 'Counting conversations' },
] as const;

export type UploadStage = 'idle' | 'storing' | 'reading' | 'parsing' | 'counting';

interface ExportDropzoneProps {
  isDragActive: boolean;
  stage: UploadStage;
  locked: boolean;
  error: string | null;
  onRetry: (() => void) | null;
  rootProps: DropzoneRootProps;
  inputProps: DropzoneInputProps;
}

const ExportDropzone: React.FC<ExportDropzoneProps> = ({
  isDragActive,
  stage,
  locked,
  error,
  onRetry,
  rootProps,
  inputProps,
}) => {
  const busy = stage !== 'idle';
  const activeIndex = stages.findIndex((item) => item.id === stage);
  const inputNode = useRef<HTMLInputElement | null>(null);
  const { ref, disabled, ...restInput } = inputProps as DropzoneInputProps & {
    ref?: Ref<HTMLInputElement>;
    disabled?: boolean;
  };

  useEffect(() => {
    if (stage === 'idle') clearFileInput(inputNode.current);
  }, [stage]);

  return (
    <div
      {...rootProps}
      data-testid="export-dropzone"
      className={`relative overflow-hidden rounded border px-4 py-6 text-center transition sm:px-8 sm:py-8 ${
        locked ? 'opacity-60' : ''
      } ${
        isDragActive
          ? 'border-primary bg-primary/10'
          : 'border-border bg-surface'
      } ${busy ? 'cursor-progress' : locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <input
        {...restInput}
        ref={(node) => {
          inputNode.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) (ref as MutableRefObject<HTMLInputElement | null>).current = node;
        }}
        disabled={locked || Boolean(disabled)}
        data-testid="export-file-input"
      />
      <div className="mx-auto grid max-w-xl gap-4">
        <div className="relative mx-auto hidden h-24 w-20 rounded border border-border bg-inset shadow-sm sm:block">
          <div className="space-y-2 p-3 pt-4">
            <div className="h-2 w-12 rounded-full bg-hairline" />
            <div className="h-2 w-full rounded-full bg-inset" />
            <div className="h-2 w-5/6 rounded-full bg-inset" />
            <div className="h-2 w-2/3 rounded-sm bg-primary/70" />
          </div>
          {busy && <div className="animate-scan absolute left-2 right-2 h-8 bg-gradient-to-b from-transparent via-primary/70 to-transparent" />}
          <div className="absolute -right-3 -top-3 grid h-8 w-8 place-items-center rounded-sm bg-primary text-primary-foreground">
            <Upload className="h-4 w-4" />
          </div>
        </div>

        {busy ? (
          <div>
            <p className="font-display text-3xl">Reading your archive</p>
            <ul className="mx-auto mt-4 max-w-xs space-y-2 text-left text-sm">
              {stages.map((item, index) => (
                <li key={item.id} className={index <= activeIndex ? 'text-foreground' : 'text-muted-foreground'}>
                  <span className={`mr-2 inline-block h-2 w-2 rounded-full ${index <= activeIndex ? 'bg-primary' : 'bg-hairline'}`} />
                  {item.label}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div>
            <p className="font-display text-3xl text-balance sm:text-4xl">
              {isDragActive ? 'Drop them.' : 'Drop one export, or several.'}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              JSON, JSONL, Markdown, text, CSV, HTML, or a ZIP from Gemini, Claude, Grok, or ChatGPT.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-sm border border-border px-3 py-1">
                <FileJson className="h-3.5 w-3.5" /> JSON
              </span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-border px-3 py-1">
                <FileArchive className="h-3.5 w-3.5" /> ZIP
              </span>
              <span className="rounded-sm border border-border px-3 py-1">MD · CSV · HTML</span>
              <span className="rounded-sm border border-border px-3 py-1">Up to 200MB</span>
            </div>
            <div className="mt-5 flex flex-col items-center gap-2">
              <button
                type="button"
                data-testid="choose-files"
                className="rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  inputNode.current?.click();
                }}
              >
                Choose files
              </button>
              <Link
                to="/read?sample=1"
                className="text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
                onClick={(event) => event.stopPropagation()}
              >
                or open the sample report
              </Link>
            </div>
          </div>
        )}
        {error && (
          <div role="alert" data-testid="upload-error" className="rounded border border-primary/40 bg-primary/10 px-4 py-3 text-left text-sm text-primary">
            <p>{error}</p>
            {onRetry && !busy && (
              <button
                type="button"
                data-testid="upload-retry"
                className="mt-3 rounded-sm bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onRetry();
                }}
              >
                Try again
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExportDropzone;
