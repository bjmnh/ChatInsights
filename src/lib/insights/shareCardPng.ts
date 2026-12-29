import { shareCard, type ShareCard } from './shareExport.ts';
import type { CaseFile } from './merge.ts';

export const SHARE_CARD_WIDTH = 1200;
export const SHARE_CARD_HEIGHT = 630;
export const SHARE_SITE = 'chatinsightson.netlify.app';

export interface ShareCardCopy {
  kicker: string;
  headline: string;
  insight: string;
  coverage: string;
  stats: string[];
  privacy: string;
  footer: string;
}

/** Codename and counts only. Names, quotes, and identifiers stay off the card. */
export function shareCardCopy(file: CaseFile): ShareCardCopy {
  const card = shareCard(file);
  const question = `${Math.round(card.questionShare * 100)}%`;
  const people = `${card.peopleCount} ${card.peopleCount === 1 ? 'person' : 'people'} named`;
  const theme = card.theme ? ` · ${card.theme}` : '';
  return {
    kicker: 'Chat Insights · report',
    headline: card.archetype || card.codename,
    insight: `${people}${theme}`,
    coverage: `${card.depth} · ${card.read} of ${card.conversations} conversations`,
    stats: [
      `${card.wordsPerMessage} words per message`,
      `${question} questions`,
      `${card.months} active month${card.months === 1 ? '' : 's'}`,
      card.providerLabel,
    ],
    privacy: 'Counts and a sketch only. No names, quotes, or identifiers.',
    footer: `Get yours free · ${SHARE_SITE}`,
  };
}

export function shareCardFileName(file: CaseFile): string {
  const slug = shareCard(file).codename.replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '') || 'case-file';
  return `${slug}-share.png`;
}

type DrawContext = {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  fillRect: (x: number, y: number, w: number, h: number) => void;
  strokeRect: (x: number, y: number, w: number, h: number) => void;
  fillText: (text: string, x: number, y: number) => void;
  beginPath: () => void;
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  stroke: () => void;
};

export function paintShareCard(ctx: DrawContext, copy: ShareCardCopy, width = SHARE_CARD_WIDTH, height = SHARE_CARD_HEIGHT): void {
  ctx.fillStyle = '#F7F3EA';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(48, 40, width - 96, height - 80);
  ctx.strokeStyle = '#DCD3C2';
  ctx.lineWidth = 1;
  ctx.strokeRect(64, 56, width - 128, height - 112);

  ctx.fillStyle = '#8A2B2B';
  ctx.fillRect(64, 56, 6, height - 112);

  ctx.fillStyle = '#8A2B2B';
  ctx.font = '500 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(copy.kicker.toUpperCase(), 96, 120);

  ctx.fillStyle = '#1E1A16';
  ctx.font = '560 48px Newsreader, Georgia, serif';
  const headline = copy.headline.length > 42 ? `${copy.headline.slice(0, 40).trim()}…` : copy.headline;
  ctx.fillText(headline, 96, 196);

  ctx.font = '500 26px "Source Sans 3", system-ui, sans-serif';
  ctx.fillText(copy.insight, 96, 248);
  ctx.font = '500 22px "Source Sans 3", system-ui, sans-serif';
  ctx.fillStyle = '#6B6258';
  ctx.fillText(copy.coverage, 96, 282);
  ctx.fillStyle = '#1E1A16';

  ctx.strokeStyle = '#DCD3C2';
  ctx.beginPath();
  ctx.moveTo(96, 300);
  ctx.lineTo(width - 96, 300);
  ctx.stroke();

  ctx.fillStyle = '#1E1A16';
  copy.stats.forEach((stat, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    ctx.fillText(stat, 96 + col * 480, 360 + row * 52);
  });

  ctx.font = '400 20px "Source Sans 3", system-ui, sans-serif';
  ctx.fillStyle = '#6B6258';
  ctx.fillText(copy.privacy, 96, 500);
  ctx.fillStyle = '#1E1A16';
  ctx.font = '600 22px "Source Sans 3", system-ui, sans-serif';
  ctx.fillText(copy.footer, 96, 545);
}

export async function renderShareCardPng(file: CaseFile, scale = 2): Promise<Blob> {
  const copy = shareCardCopy(file);
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_WIDTH * scale;
  canvas.height = SHARE_CARD_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser could not draw the share card.');
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  ctx.scale(scale, scale);
  paintShareCard(ctx, copy);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The share card image could not be made.');
  return blob;
}

export function canCopyPng(clip: Pick<Clipboard, 'write'> | undefined = typeof navigator === 'undefined' ? undefined : navigator.clipboard): boolean {
  return Boolean(clip && typeof clip.write === 'function' && typeof ClipboardItem !== 'undefined');
}

export async function copyPngBlob(blob: Blob, clip: Clipboard = navigator.clipboard): Promise<void> {
  await clip.write([new ClipboardItem({ 'image/png': blob })]);
}

export function canSharePngFile(nav: Pick<Navigator, 'share' | 'canShare'> | undefined = typeof navigator === 'undefined' ? undefined : navigator): boolean {
  if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function') return false;
  try {
    const probe = new File([new Uint8Array([137, 80, 78, 71])], 'card.png', { type: 'image/png' });
    return nav.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function shareOrDownloadCard(
  file: CaseFile,
  options: {
    nav?: Navigator;
    render?: (file: CaseFile) => Promise<Blob>;
    download?: (filename: string, blob: Blob) => void;
  } = {},
): Promise<'shared' | 'downloaded'> {
  const nav = options.nav ?? navigator;
  const blob = await (options.render ?? renderShareCardPng)(file);
  const filename = shareCardFileName(file);
  const png = new File([blob], filename, { type: 'image/png' });
  if (canSharePngFile(nav)) {
    try {
      await nav.share({
        files: [png],
        title: shareCard(file).codename,
        text: 'Codename and counts only. No names, quotes, or identifiers.',
        url: `https://${SHARE_SITE}`,
      });
      return 'shared';
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'shared';
    }
  }
  (options.download ?? downloadBlob)(filename, blob);
  return 'downloaded';
}

export type { ShareCard };
