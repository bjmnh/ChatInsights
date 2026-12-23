export interface EvidenceSource {
  id: string;
  label: string;
}

export function EvidenceChips({
  labels = [],
  sources,
  onOpen,
}: {
  labels?: string[];
  sources?: EvidenceSource[];
  onOpen?: (id: string) => void;
}) {
  const items = (sources?.length ? sources : labels.map((label) => ({ id: '', label }))).
    map((item) => ({ id: item.id, label: item.label.trim() })).
    filter((item) => item.label);
  if (!items.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((item) => {
        const className = 'cite-chip';
        if (onOpen && item.id) {
          return (
            <button
              key={`${item.id}-${item.label}`}
              type="button"
              className={`${className} cursor-pointer underline-offset-2 hover:underline`}
              onClick={() => onOpen(item.id)}
            >
              {item.label}
            </button>
          );
        }
        return (
          <span key={item.label} className={className}>
            {item.label}
          </span>
        );
      })}
    </div>
  );
}

export function ConfidenceMeter({ value, tone = 'light' }: { value: number; tone?: 'light' | 'dark' }) {
  const width = Math.max(0, Math.min(100, Math.round(value * 100)));
  const bar = 'bg-primary';
  const track = tone === 'dark' ? 'bg-highlight/80' : 'bg-inset';
  const ink = tone === 'dark' ? 'text-ink' : 'text-muted-foreground';
  return (
    <div className="mt-2">
      <div className={`mb-1 flex justify-between font-mono text-[11px] uppercase tracking-[0.16em] ${ink}`}>
        <span>Confidence</span>
        <span>{width}%</span>
      </div>
      <div className={`h-1.5 overflow-hidden rounded-full ${track}`} role="meter" aria-valuenow={width} aria-valuemin={0} aria-valuemax={100} aria-label="Confidence">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function StatBlocks({ stats }: { stats: Array<{ label: string; value: string }> }) {
  if (!stats.length) return null;
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded border border-border bg-inset px-3 py-3">
          <div className="text-2xl font-semibold text-foreground">{stat.value}</div>
          <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{stat.label}</div>
        </div>
      ))}
    </div>
  );
}

export function MeterRows({ meters }: { meters: Array<{ label: string; value: number }> }) {
  if (!meters.length) return null;
  return (
    <div className="mt-4 space-y-3">
      {meters.map((meter) => {
        const width = Math.max(0, Math.min(100, Math.round(meter.value * 100)));
        return (
          <div key={meter.label}>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>{meter.label}</span>
              <span>{width}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-inset">
              <div className="h-full rounded-full bg-gradient-to-r from-primary to-oxblood-hover" style={{ width: `${width}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
