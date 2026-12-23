import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { EXPORT_CHECKLIST, exportRequestMark, setExportRequested, type ExportProviderId } from '../../lib/insights/exportChecklist';

const ExportChecklist: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<ExportProviderId>('chatgpt');
  const [marks, setMarks] = useState(() => Object.fromEntries(EXPORT_CHECKLIST.map((item) => [item.id, exportRequestMark(item.id)])));
  const current = EXPORT_CHECKLIST.find((item) => item.id === provider) ?? EXPORT_CHECKLIST[0];
  const mark = marks[current.id];

  return (
    <section className="mt-8 rounded-2xl border border-white/10" data-testid="export-checklist">
      <button
        type="button"
        className="flex w-full items-center justify-between px-4 py-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="font-medium">Export checklist</span>
        <span className="text-sm text-muted-foreground">{open ? 'Hide' : 'Show steps'}</span>
      </button>
      {open && (
        <div className="border-t border-white/10 px-4 py-4">
          <div className="flex flex-wrap gap-2">
            {EXPORT_CHECKLIST.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rounded-full border px-3 py-1 text-sm ${item.id === current.id ? 'border-primary text-primary' : 'border-white/15 text-muted-foreground'}`}
                onClick={() => setProvider(item.id)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            {current.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="mt-3 text-sm">We need: {current.need}</p>
          <a className="mt-2 inline-block text-sm text-primary underline" href={current.href} target="_blank" rel="noreferrer">Official export page</a>
          <label className="mt-4 flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={Boolean(mark)}
              data-testid={`export-requested-${current.id}`}
              onChange={(event) => {
                const next = setExportRequested(current.id, event.target.checked);
                setMarks((existing) => ({ ...existing, [current.id]: next }));
              }}
            />
            <span>
              I have requested my export
              {mark && <span className="mt-1 block text-muted-foreground">Marked {new Date(mark.requestedAt).toLocaleString()}</span>}
            </span>
          </label>
          <p className="mt-3 text-sm">
            <Link to={current.path} className="text-primary underline">{current.name} export guide</Link>
          </p>
        </div>
      )}
    </section>
  );
};

export default ExportChecklist;
