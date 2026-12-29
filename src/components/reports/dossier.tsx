import React, { createContext, useState } from 'react';

export interface DossierMeta {
  caseNo: string;
  subject: string;
}

const DossierContext = createContext<DossierMeta | null>(null);

export function DossierFrame({ meta, children }: { meta: DossierMeta; children: React.ReactNode }) {
  return (
    <DossierContext.Provider value={meta}>
      {children}
    </DossierContext.Provider>
  );
}

export function DossierKicker({ label, subtitle }: { label: string; subtitle: string }) {
  return (
    <div className="mb-3 font-mono">
      <p className="text-[11px] uppercase tracking-[0.22em] text-primary">{label}</p>
      {subtitle ? <p className="text-xs tracking-wide text-foreground/70">{subtitle}</p> : null}
    </div>
  );
}

export function Stamp({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none inline-block rotate-[-8deg] border-[3px] border-primary px-2 py-0.5 font-mono text-[11px] font-black tracking-[0.18em] text-primary ${className}`}
    >
      {text}
    </div>
  );
}

export function Redaction({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={open}
      aria-label={open ? undefined : 'Redacted. Reveal on this device only.'}
      onClick={() => setOpen((value) => !value)}
      className="rounded-sm border border-border bg-ink px-2 py-0.5 font-mono text-xs text-transparent hover:text-surface focus-visible:text-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:text-surface"
      title="Declassify on this device only"
    >
      <span aria-hidden={!open} className={open ? '' : 'select-none'}>{text}</span>
    </button>
  );
}

export function Paperclip({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 48" className={`h-12 w-6 text-ink-muted ${className}`} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 14c0-4 8-4 8 0v18c0 5-8 5-8 0V16c0-2 4-2 4 0v14" strokeLinecap="round" />
    </svg>
  );
}
