import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { CaseFile } from '../../lib/insights/merge';
import {
  canCopyPng,
  canSharePngFile,
  copyPngBlob,
  downloadBlob,
  renderShareCardPng,
  shareCardFileName,
  SHARE_SITE,
} from '../../lib/insights/shareCardPng';
import { shareCard } from '../../lib/insights/shareExport';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

export function SharePreviewDialog({
  file,
  open,
  onOpenChange,
}: {
  file: CaseFile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    setBusy(true);
    renderShareCardPng(file).then((next) => {
      if (cancelled) return;
      objectUrl = URL.createObjectURL(next);
      setBlob(next);
      setUrl(objectUrl);
    }).catch(() => {
      if (!cancelled) toast.error('The share card could not be drawn.');
    }).finally(() => {
      if (!cancelled) setBusy(false);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, open]);

  const filename = shareCardFileName(file);
  const canShare = canSharePngFile();
  const canCopy = canCopyPng();

  const download = () => {
    if (!blob) return;
    downloadBlob(filename, blob);
    toast.success('Share card downloaded.');
  };

  const share = async () => {
    if (!blob) return;
    const png = new File([blob], filename, { type: 'image/png' });
    try {
      await navigator.share({
        files: [png],
        title: shareCard(file).codename,
        text: 'Counts and a sketch only. No names, quotes, or identifiers.',
        url: `https://${SHARE_SITE}`,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      toast.error('Sharing is not available in this browser.');
    }
  };

  const copy = async () => {
    if (!blob) return;
    try {
      await copyPngBlob(blob);
      toast.success('Share card copied.');
    } catch {
      toast.error('This browser could not copy the image.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[110] max-w-2xl border-border bg-surface" data-testid="share-preview">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Share card</DialogTitle>
          <DialogDescription>
            Preview the card, then download, share, or copy it. Names, emails, and phone numbers stay off the image.
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-hidden rounded-sm border border-border bg-paper">
          {url ? (
            <img src={url} alt="Share card preview" className="h-auto w-full" />
          ) : (
            <p className="p-8 text-sm text-muted-foreground">{busy ? 'Drawing the card…' : 'The preview is not ready yet.'}</p>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" onClick={download} disabled={!blob}>Download PNG</Button>
          {canShare && <Button type="button" variant="outline" onClick={() => { void share(); }} disabled={!blob}>Share</Button>}
          {canCopy && <Button type="button" variant="outline" onClick={() => { void copy(); }} disabled={!blob}>Copy image</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
