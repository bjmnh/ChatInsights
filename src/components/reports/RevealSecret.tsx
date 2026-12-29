import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '../ui/button';
import { riskLabel } from '../../lib/insights/risk';

export function RevealSecret({ value, label = 'detail' }: { value: string; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="reveal-secret">
      {open ? (
        <span className="rounded-sm border border-border bg-surface px-2 py-1 font-mono text-sm text-ink">{value}</span>
      ) : (
        <span className="inline-block select-none rounded-sm border border-border bg-ink px-8 py-1 font-mono text-xs tracking-widest text-surface/40">
          Hidden
        </span>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen((current) => !current)}
        className="h-7 border border-border bg-highlight px-3 font-mono text-xs text-ink hover:bg-highlight"
        aria-pressed={open}
        aria-label={open ? `Hide ${label}` : `Reveal ${label}`}
      >
        {open ? <EyeOff className="mr-1 h-3 w-3" /> : <Eye className="mr-1 h-3 w-3" />}
        {open ? 'Hide' : 'Reveal'}
      </Button>
    </div>
  );
}

export function RiskBadge({ level }: { level: string }) {
  const high = /high/i.test(level);
  const medium = /medium/i.test(level);
  return (
    <span
      className={`rounded-sm px-2 py-0.5 font-mono text-xs font-semibold ${
        high ? 'bg-primary text-primary-foreground' : medium ? 'bg-highlight text-ink' : 'bg-inset text-ink'
      }`}
    >
      {riskLabel(level)}
    </span>
  );
}
