import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Calendar,
  ChevronDown,
  Eye,
  FileText,
  Globe,
  MapPin,
  Shield,
  Tv,
  Users,
} from 'lucide-react';
import type { NormalizedConversation } from '../../lib/conversationParser/types';
import { cardStateLabel } from '../../lib/insights/depth';
import type { CardId } from '../../lib/insights/depth';
import { cardCitationCount, cardPreviews, EMPTY_IN_CHATS, EMPTY_RECORD, emptyCardCopy, filedStamp, formatFiledDate, hydratePremiumReport, publicSubjectName, reportSubtitle, sentenceCase, sourceChips, titleCaseProper, type PremiumReportShape } from '../../lib/insights/hydratePremium';
import { journalEntries } from '../../lib/insights/journal';
import { savedCostLabel } from '../../lib/insights/ledger';
import { JUMP_SECTION_IDS, pickActiveJumpSection } from '../../lib/insights/jumpBar';
import { providerLabel } from '../../lib/insights/providerPortrait';
import { caseMarkdown, type FootnoteSource } from '../../lib/insights/shareExport';
import { CARD_HEADINGS, EMPTY_CARD_LINE } from '../../lib/insights/cardCopy';
import { decisionText, displayBadge, plainPartialDetail, reportStatus, retryActionLabel, unreadCount, type CaseFile, type Cited } from '../../lib/insights/merge';
import type { CompleteRequest, CompleteResult } from '../../lib/insights/adapters';
import AskPanel from './AskPanel';
import ChatSearchPanel from './ChatSearchPanel';
import type { AskKeyChoice } from '../../lib/insights/askKey';
import MonthlyRecap from './MonthlyRecap';
import TopicMap from './TopicMap';
import CaseTimeline from './CaseTimeline';
import LoopGraph from './LoopGraph';
import ReceiptDrawer from './ReceiptDrawer';
import { DossierFrame, DossierKicker, Paperclip } from '../reports/dossier';
import { caseNumberFor } from '../../lib/insights/caseNumber';
import { catalogModel } from '../../lib/insights/prices';
import { FBIReportCard } from '../reports/FBIReportCard';
import { LinguisticFingerprintCard } from '../reports/LinguisticFingerprintCard';
import { Top5ConversationsCard } from '../reports/Top5ConversationsCard';
import { RealityTVPersonaCard } from '../reports/RealityTVPersonaCard';
import { UnfilteredMirrorCard } from '../reports/UnfilteredMirrorCard';
import { PIISafetyCompassCard } from '../reports/PIISafetyCompassCard';
import { DigitalDoppelgangerCard } from '../reports/DigitalDoppelgangerCard';
import { ConfidenceMeter, EvidenceChips } from '../reports/reportPolish';
import { SharePreviewDialog } from './SharePreviewDialog';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

type OriginalId = 'fbi' | 'linguistic' | 'top5' | 'reality' | 'mirror' | 'pii' | 'doppelganger';

const ORIGINAL: Array<{
  id: OriginalId;
  card: CardId;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  iconBg: string;
  textColor: string;
  borderColor: string;
  hoverBorder: string;
  badgeClass: string;
  dossier: string;
  openLabel: string;
  key: keyof PremiumReportShape;
}> = [
  { id: 'fbi', card: 'file', title: CARD_HEADINGS.fbi.title, dossier: CARD_HEADINGS.fbi.kicker, openLabel: 'Read profile', icon: Brain, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-highlight/70 text-primary border-border', key: 'fbiReport' },
  { id: 'linguistic', card: 'style', title: CARD_HEADINGS.linguistic.title, dossier: CARD_HEADINGS.linguistic.kicker, openLabel: 'Read how you write', icon: FileText, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-primary', badgeClass: 'bg-inset text-primary border-border', key: 'linguisticFingerprint' },
  { id: 'top5', card: 'notable', title: CARD_HEADINGS.top5.title, dossier: CARD_HEADINGS.top5.kicker, openLabel: 'View threads', icon: Users, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-primary border-border', key: 'topInterestingConversations' },
  { id: 'reality', card: 'stranger', title: CARD_HEADINGS.reality.title, dossier: CARD_HEADINGS.reality.kicker, openLabel: 'Read archetype', icon: Tv, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-primary/20 text-primary border-border', key: 'realityTVPersona' },
  { id: 'mirror', card: 'stranger', title: CARD_HEADINGS.mirror.title, dossier: CARD_HEADINGS.mirror.kicker, openLabel: 'Read notes', icon: Eye, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-foreground border-border', key: 'unfilteredMirror' },
  { id: 'pii', card: 'sensitive', title: CARD_HEADINGS.pii.title, dossier: CARD_HEADINGS.pii.kicker, openLabel: 'Check details', icon: Shield, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-primary border-border', key: 'piiSafetyCompass' },
  { id: 'doppelganger', card: 'usage', title: CARD_HEADINGS.doppelganger.title, dossier: CARD_HEADINGS.doppelganger.kicker, openLabel: 'Open card', icon: Globe, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-primary border-border', key: 'digitalDoppelganger' },
];

const EXTRA: Array<{
  id: CardId;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  iconBg: string;
  textColor: string;
  borderColor: string;
  hoverBorder: string;
  badgeClass: string;
  dossier: string;
  openLabel: string;
}> = [
  { id: 'people', title: CARD_HEADINGS.people.title, dossier: CARD_HEADINGS.people.kicker, openLabel: 'View people', icon: Users, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-highlight/70 text-primary border-border' },
  { id: 'places', title: CARD_HEADINGS.places.title, dossier: CARD_HEADINGS.places.kicker, openLabel: 'View places', icon: MapPin, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-primary border-border' },
  { id: 'timeline', title: CARD_HEADINGS.timeline.title, dossier: CARD_HEADINGS.timeline.kicker, openLabel: 'View timeline', icon: Calendar, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-muted-foreground border-border' },
  { id: 'decisions', title: CARD_HEADINGS.decisions.title, dossier: CARD_HEADINGS.decisions.kicker, openLabel: 'View decisions', icon: Brain, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-muted-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-primary', badgeClass: 'bg-highlight/50 text-primary border-border' },
  { id: 'loops', title: CARD_HEADINGS.loops.title, dossier: CARD_HEADINGS.loops.kicker, openLabel: 'View questions', icon: FileText, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-border', badgeClass: 'bg-inset text-primary border-border' },
  { id: 'mind', title: CARD_HEADINGS.mind.title, dossier: CARD_HEADINGS.mind.kicker, openLabel: 'Read notes', icon: Eye, gradient: 'from-paper via-surface to-paper', iconBg: 'bg-inset', textColor: 'text-foreground', borderColor: 'border-border', hoverBorder: 'hover:border-primary', badgeClass: 'bg-inset text-foreground border-border' },
];

function citationLabel(item: Cited): string {
  return item.v.split('·')[0]?.trim() || item.v;
}

function FactBlock({ item, titles, order, onOpen }: { item: Cited; titles: Map<string, string>; order: Map<string, number>; onOpen?: (id: string, quote: string | null, label?: string | null) => void }) {
  const from = sourceChips(item.ev, titles, order);
  return (
    <div className="finding">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Finding</p>
      <p className="mt-1 text-lg leading-relaxed text-foreground">{sentenceCase(item.v)}</p>
      {item.quote && (
        <blockquote className="pull-quote mt-3">
          <span className="mb-1 block font-mono text-[10px] uppercase tracking-[0.18em] text-primary">Evidence</span>
          “{item.quote}”
        </blockquote>
      )}
      <ConfidenceMeter value={item.conf} />
      {from.length > 0 && (
        <div className="text-muted-foreground">
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em]">Source</p>
          <EvidenceChips sources={from} onOpen={onOpen ? (id) => onOpen(id, item.quote, citationLabel(item)) : undefined} />
        </div>
      )}
    </div>
  );
}

function EmptyFile({ title, message, nested = false }: { title: string; message: string; nested?: boolean }) {
  return (
    <div className={nested ? '' : 'mx-auto max-w-3xl px-6 py-16'}>
      {!nested && <h1 className="font-display text-4xl text-foreground">{title}</h1>}
      <p className={`${nested ? '' : 'mt-6 '}rounded-sm border border-dashed border-border bg-surface p-6 font-mono text-sm uppercase tracking-[0.16em] text-foreground`}>
        {message}
      </p>
    </div>
  );
}

function originalSlide(id: OriginalId, hydrated: PremiumReportShape, file: CaseFile, caseNo: string): React.ReactNode {
  const insight = ORIGINAL.find((item) => item.id === id);
  const title = insight?.title ?? 'Report';
  const searched = insight ? file.cardStatus[insight.card] !== 'not-searched' : true;
  const blank = (message = emptyCardCopy(searched) === EMPTY_IN_CHATS ? EMPTY_CARD_LINE : emptyCardCopy(searched)) => <EmptyFile title={title} message={message} />;
  if (id === 'fbi' && hydrated.fbiReport) return <FBIReportCard data={hydrated.fbiReport} caseNo={caseNo} filedAt={file.filedAt} />;
  if (id === 'linguistic' && hydrated.linguisticFingerprint) return <LinguisticFingerprintCard data={hydrated.linguisticFingerprint} months={file.styleByMonth} />;
  if (id === 'top5' && hydrated.topInterestingConversations) return <Top5ConversationsCard data={hydrated.topInterestingConversations} />;
  if (id === 'reality' && hydrated.realityTVPersona) return <RealityTVPersonaCard data={hydrated.realityTVPersona} />;
  if (id === 'mirror' && hydrated.unfilteredMirror && hydrated.unfilteredMirror.observation !== EMPTY_RECORD && hydrated.unfilteredMirror.observation !== EMPTY_IN_CHATS) {
    return <UnfilteredMirrorCard data={hydrated.unfilteredMirror} />;
  }
  if (id === 'pii' && hydrated.piiSafetyCompass) return <PIISafetyCompassCard data={hydrated.piiSafetyCompass} />;
  if (id === 'doppelganger' && hydrated.digitalDoppelganger) return <DigitalDoppelgangerCard data={hydrated.digitalDoppelganger} />;
  return blank();
}

function extraSlide(file: CaseFile, insight: (typeof EXTRA)[number], titles: Map<string, string>, order: Map<string, number>, onOpen?: (id: string, quote: string | null, label?: string | null) => void): React.ReactNode {
  const state = file.cardStatus[insight.id];
  const blocks = extraFacts(file, insight.id).filter((item) => item.v.trim());
  const empty = state === 'not-searched' || blocks.length === 0;
  return (
    <ExtraScreen
      dossier={insight.dossier}
      title={insight.title}
      note={empty ? null : cardStateLabel(state, file.model.depth)}
    >
      {empty ? <EmptyFile nested title={insight.title} message={EMPTY_CARD_LINE} /> : blocks.map((item) => <FactBlock key={`${item.v}-${item.ev[0] || item.quote}`} item={item} titles={titles} order={order} onOpen={onOpen} />)}
    </ExtraScreen>
  );
}

function ExtraScreen({
  dossier,
  title,
  note,
  children,
}: {
  dossier: string;
  title: string;
  note?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="px-4 pb-16 pt-6 sm:px-8">
      <div className="relative mx-auto mt-8 max-w-4xl rounded-sm border border-border bg-surface p-6">
        <Paperclip className="absolute -top-6 left-8 drop-shadow-md" />
        <DossierKicker label={dossier} subtitle="" />
        <h1 className="font-display text-4xl text-foreground sm:text-5xl">{title}</h1>
        {note && <p className="mt-3 font-mono text-sm uppercase tracking-[0.14em] text-muted-foreground">{note}</p>}
        <div className="mt-8 space-y-4">{children}</div>
      </div>
    </div>
  );
}

const ReportView: React.FC<{
  caseFile: CaseFile;
  conversations: NormalizedConversation[];
  onDownload: () => void;
  onSave?: () => Promise<void> | void;
  onRetryUnread?: () => void;
  onContinue?: () => void;
  onRetryWriteUp?: () => void;
  retryNote?: string;
  onClose?: () => void;
  saveMessage?: string;
  demo?: boolean;
  onAttachExport?: (file: File) => void;
  attachError?: string;
  ask?: {
    prices: { input: number; output: number };
    budget?: { maxTokens?: number; maxDollars?: number };
    complete?: (request: CompleteRequest) => Promise<CompleteResult>;
    keyNote?: string;
    keyChoices?: AskKeyChoice[];
    onPickKey?: (choice: AskKeyChoice) => void;
  };
  onCaseFile?: (file: CaseFile) => void;
}> = ({ caseFile, conversations, onDownload, onSave, onClose, saveMessage, demo, onRetryUnread, onContinue, onRetryWriteUp, retryNote, onAttachExport, attachError, ask, onCaseFile }) => {
  const [savedLabel, setSavedLabel] = useState<'Save to account' | 'Saved' | 'Update saved copy'>('Save to account');
  const order = useMemo(() => new Map(conversations.map((conversation, index) => [conversation.id, index])), [conversations]);
  const titles = useMemo(() => {
    const map = new Map(conversations.map((conversation) => [conversation.id, conversation.title]));
    for (const item of caseFile.notable) {
      if (item.title && !map.has(item.id)) map.set(item.id, item.title);
    }
    return map;
  }, [conversations, caseFile.notable]);
  const hydrated = useMemo(() => hydratePremiumReport(caseFile, titles), [caseFile, titles]);
  const previews = useMemo(() => cardPreviews(caseFile, hydrated), [caseFile, hydrated]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('cards');
  const [receipt, setReceipt] = useState<{ id: string; quote: string | null; label: string | null } | null>(null);
  const openReceipt = (id: string, quote: string | null, label?: string | null) => setReceipt({ id, quote, label: label ?? null });
  const status = reportStatus(caseFile);
  const badge = displayBadge(caseFile, Boolean(demo));
  const detailRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const codename = publicSubjectName(caseFile);
  useEffect(() => {
    setSavedLabel('Save to account');
  }, [caseFile.coverage.partial, caseFile.coverage.read, caseFile.coverage.failed, caseFile.coverage.narrative]);
  const caseNo = caseNumberFor(caseFile, conversations.map((conversation) => conversation.id));
  const frame = (node: React.ReactNode) => (
    <DossierFrame meta={{ caseNo, subject: codename }}>
      {node}
      <ReceiptDrawer
        conversationId={receipt?.id ?? null}
        quote={receipt?.quote ?? null}
        label={receipt?.label ?? null}
        conversations={conversations}
        onClose={() => setReceipt(null)}
        onAttach={onAttachExport}
        attachError={attachError}
      />
    </DossierFrame>
  );
  const slides = useMemo(() => {
    const original = ORIGINAL.flatMap((insight) => {
      const empty = originalCardEmpty(insight.id, hydrated, caseFile);
      return empty ? [] : [{ id: insight.id, node: originalSlide(insight.id, hydrated, caseFile, caseNo) }];
    });
    const extra = EXTRA.flatMap((insight) => {
      const empty = extraCardEmpty(caseFile, insight.id);
      return empty ? [] : [{ id: insight.id, node: extraSlide(caseFile, insight, titles, order, openReceipt) }];
    });
    return [...original, ...extra];
  }, [caseFile, hydrated, titles, order, caseNo]);

  useEffect(() => {
    if (viewerIndex == null) return;
    detailRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [viewerIndex]);

  useEffect(() => {
    if (viewerIndex != null) return;
    const root = reportRef.current;
    if (!root) return;
    const sectionIds = JUMP_SECTION_IDS.filter((id) => root.querySelector(`#${id}`));
    const updateActive = () => {
      const rootTop = root.getBoundingClientRect().top;
      const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 48;
      const nav = root.querySelector('nav[aria-label="Case file sections"]');
      const marker = (nav instanceof HTMLElement ? nav.getBoundingClientRect().height : 56) + 24;
      const tops = sectionIds.map((id) => {
        const node = root.querySelector(`#${id}`);
        return node instanceof HTMLElement ? Math.round(node.getBoundingClientRect().top - rootTop) : Number.POSITIVE_INFINITY;
      });
      setActiveSection(pickActiveJumpSection({
        ids: sectionIds,
        tops,
        marker,
        atBottom,
        viewportHeight: root.clientHeight,
      }));
    };
    updateActive();
    root.addEventListener('scroll', updateActive, { passive: true });
    return () => root.removeEventListener('scroll', updateActive);
  }, [viewerIndex, caseFile]);

  const moveViewer = (delta: number) => {
    setViewerIndex((current) => {
      if (current == null) return current;
      return Math.min(slides.length - 1, Math.max(0, current + delta));
    });
  };

  if (viewerIndex != null) {
    const index = Math.min(viewerIndex, slides.length - 1);
    return frame(
      <div ref={detailRef} className="fixed inset-x-0 bottom-0 top-16 z-[70] overflow-y-auto bg-background pb-8">
        <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-background/95 px-4 py-3">
          <Button variant="outline" onClick={() => setViewerIndex(null)} className="border border-border bg-surface text-foreground hover:bg-inset focus-visible:ring-2 focus-visible:ring-ring">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Overview
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" aria-label="Previous card" disabled={index === 0} onClick={() => moveViewer(-1)} className="border border-border bg-surface text-foreground hover:bg-inset focus-visible:ring-2 focus-visible:ring-ring">
              Previous
            </Button>
            <p className="font-mono text-xs tracking-widest text-muted-foreground">{index + 1} of {slides.length}</p>
            <Button type="button" variant="outline" aria-label="Next card" disabled={index >= slides.length - 1} onClick={() => moveViewer(1)} className="border border-border bg-surface text-foreground hover:bg-inset focus-visible:ring-2 focus-visible:ring-ring">
              Next
            </Button>
          </div>
        </div>
        <div key={slides[index]?.id} className="pt-4">{slides[index]?.node}</div>
      </div>,
    );
  }

  const jumpTo = (id: string) => {
    setActiveSection(id);
    const root = reportRef.current;
    const node = root?.querySelector(`#${id}`);
    if (!root || !(node instanceof HTMLElement)) return;
    const nav = root.querySelector('nav[aria-label="Case file sections"]');
    const offset = (nav instanceof HTMLElement ? nav.getBoundingClientRect().height : 56) + 16;
    const top = root.scrollTop + (node.getBoundingClientRect().top - root.getBoundingClientRect().top) - offset;
    root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  return frame(
    <div ref={reportRef} data-testid="report" className="fixed inset-x-0 bottom-0 top-16 z-[60] overflow-y-auto bg-background pb-24">
      <div className="relative mx-auto max-w-6xl px-4 py-6">
        <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="border-y border-border py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">
                Report No. {caseNo} · {filedStamp(caseFile)}
              </p>
              <h1 className="mt-2 font-display text-4xl text-foreground md:text-5xl">Subject: {codename}</h1>
              <p className="mt-2 max-w-2xl text-base text-muted-foreground">{reportSubtitle(caseFile)}</p>
            </div>
            <Badge
              variant="outline"
              className={badge === 'Partial report' ? 'border-primary/40 bg-highlight/70 text-foreground' : 'border-border bg-inset text-foreground'}
              data-testid={demo ? 'sample-banner' : badge === 'Partial report' ? 'partial-banner' : 'complete-banner'}
            >
              {badge}
            </Badge>
          </div>
        </motion.header>
        <nav className="sticky top-0 z-30 -mx-4 mb-8 flex flex-wrap gap-2 border-b border-border bg-background px-4 py-3" aria-label="Case file sections">
          {[
            ['cards', 'Cards'],
            ['decisions', 'Decisions'],
            ['timelines', 'Timelines'],
            ['search', 'Search'],
            ['ask', 'Ask'],
          ].map(([id, label]) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => jumpTo(id)}
                className={active
                  ? 'rounded-sm border border-primary bg-primary px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-primary-foreground'
                  : 'rounded-sm border border-border bg-surface px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:border-primary hover:text-foreground'}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center">
            {onClose && (
              <Button variant="outline" onClick={onClose} className="border-border text-foreground hover:bg-inset">Close</Button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div className="inline-flex">
              <Button onClick={() => setShareOpen(true)} className="rounded-r-none">
                Share card
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-label="More share options" className="rounded-l-none border-l border-primary-foreground/30 px-2">
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setShareOpen(true)}>
                    Share card
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShareOpen(true)}>
                    Download PNG
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <Button variant="ghost" size="sm" onClick={onDownload} className="text-muted-foreground hover:text-foreground">JSON</Button>
            <Button variant="ghost" size="sm" onClick={() => downloadText(markdownName(caseFile), 'text/markdown', markdownFor(caseFile, conversations))} className="text-muted-foreground hover:text-foreground">Markdown</Button>
            {onSave && !demo && (
              <Button variant="outline" onClick={() => {
                Promise.resolve(onSave()).then(() => {
                  setSavedLabel(caseFile.coverage.partial ? 'Update saved copy' : 'Saved');
                }).catch(() => undefined);
              }} className="border-border text-foreground hover:bg-inset">{savedLabel}</Button>
            )}
            {(() => {
              const retryLabel = retryActionLabel(caseFile);
              const retryClick = retryLabel === 'Clear cap and continue'
                ? onContinue
                : retryLabel === 'Retry unread conversations'
                  ? onRetryUnread
                  : onRetryWriteUp;
              if (!retryLabel || !retryClick) return null;
              return (
                <Button variant="outline" onClick={retryClick} className="border-border text-foreground hover:bg-inset">{retryLabel}</Button>
              );
            })()}
          </div>
        </div>

        {retryNote && (
          <div className="mb-8 rounded border border-border bg-inset px-4 py-3 text-foreground" data-testid="retry-note">{retryNote}</div>
        )}
        {status.badge === 'Partial report' && unreadCount(caseFile) > 0 && (
          <div className="mb-8 rounded border border-primary/40 bg-highlight/50 px-4 py-3 text-foreground" data-testid="partial-banner">
            {plainPartialDetail(caseFile)} Unread conversations: {unreadCount(caseFile)}. This is not saved as a complete success.
          </div>
        )}
        {status.badge === 'Partial report' && unreadCount(caseFile) === 0 && (
          <div className="mb-8 rounded border border-primary/40 bg-highlight/50 px-4 py-3 text-foreground" data-testid="partial-banner">
            {plainPartialDetail(caseFile)}
          </div>
        )}
        {caseFile.supportNote && !demo && (
          <p className="mb-8 rounded border border-border bg-highlight/40 px-4 py-3 text-sm text-foreground" data-testid="support-note">{caseFile.supportNote}</p>
        )}
        {saveMessage && <p className="mb-6 text-sm text-muted-foreground">{saveMessage}</p>}

        <div id="cards" className="grid scroll-mt-28 grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {ORIGINAL.map((insight, index) => {
            const state = caseFile.cardStatus[insight.card];
            const empty = originalCardEmpty(insight.id, hydrated, caseFile);
            const quiet = state === 'not-searched' || empty;
            return (
              <Tile
                key={insight.id}
                index={index}
                title={insight.title}
                subtitle={insight.dossier}
                description={empty ? EMPTY_CARD_LINE : previews[insight.id]}
                icon={insight.icon}
                textColor={insight.textColor}
                borderColor={insight.borderColor}
                hoverBorder={insight.hoverBorder}
                quiet={quiet}
                citations={cardCitationCount(caseFile, insight.id)}
                openLabel={empty ? '' : insight.openLabel}
                onClick={() => {
                  if (empty) return;
                  const next = slides.findIndex((slide) => slide.id === insight.id);
                  if (next >= 0) setViewerIndex(next);
                }}
              />
            );
          })}
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Click a card to open it. Cards this depth did not search stay on the grid and say so.
        </p>

        <div id="decisions" className="mt-12 scroll-mt-28">
          <DecisionJournal file={caseFile} titles={titles} order={order} onOpen={openReceipt} />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {EXTRA.filter((insight) => insight.id !== 'decisions' || journalEntries(caseFile).length === 0).map((insight, index) => {
            const empty = extraCardEmpty(caseFile, insight.id);
            const quiet = caseFile.cardStatus[insight.id] === 'not-searched' || empty;
            return (
              <Tile
                key={insight.id}
                index={ORIGINAL.length + index}
                title={insight.title}
                subtitle={insight.dossier}
                description={empty ? EMPTY_CARD_LINE : previews[insight.id]}
                icon={insight.icon}
                textColor={insight.textColor}
                borderColor={insight.borderColor}
                hoverBorder={insight.hoverBorder}
                quiet={quiet}
                citations={cardCitationCount(caseFile, insight.id)}
                openLabel={empty ? '' : insight.openLabel}
                onClick={() => {
                  if (empty) return;
                  const next = slides.findIndex((slide) => slide.id === insight.id);
                  if (next >= 0) setViewerIndex(next);
                }}
              />
            );
          })}
        </div>

        <div className="mt-12">
          <ChangesSince file={caseFile} titles={titles} order={order} onOpen={openReceipt} />
          <ProviderComparison file={caseFile} titles={titles} order={order} onOpen={openReceipt} />
          <div id="timelines" className="scroll-mt-28">
            <CaseTimeline caseFile={caseFile} conversations={conversations} onOpen={openReceipt} />
            <LoopGraph caseFile={caseFile} onOpen={openReceipt} />
          </div>
          <MonthlyRecap caseFile={caseFile} conversations={conversations} onOpen={openReceipt} />
          <TopicMap caseFile={caseFile} conversations={conversations} onOpen={openReceipt} />
          <ChatSearchPanel caseFile={caseFile} conversations={conversations} onOpen={openReceipt} />
          <AskPanel
            caseFile={caseFile}
            conversations={conversations}
            titles={titles}
            order={order}
            prices={ask?.prices ?? { input: catalogModel(caseFile.model.provider, caseFile.model.id)?.input ?? 0, output: catalogModel(caseFile.model.provider, caseFile.model.id)?.output ?? 0 }}
            budget={ask?.budget}
            complete={ask?.complete}
            keyNote={ask?.keyNote}
            keyChoices={ask?.keyChoices}
            onPickKey={ask?.onPickKey}
            onCaseFile={onCaseFile ?? (() => undefined)}
            onOpen={openReceipt}
            sample={Boolean(demo)}
          />
        </div>

        <footer className="mt-4 border-t border-border pt-6">
          <p className="font-mono text-xs text-muted-foreground" data-testid="cost-ledger">{savedCostLabel(caseFile, Boolean(demo))}</p>
          <p className="mt-2 text-sm text-muted-foreground">{status.detail}</p>
          {caseFile.coverage.viaProxy && (
            <p className="mt-2 text-sm text-muted-foreground">At least one batch passed through Chat Insights’ server because the browser could not call the provider. It was not stored.</p>
          )}
        </footer>
      </div>
      <SharePreviewDialog file={caseFile} open={shareOpen} onOpenChange={setShareOpen} />
    </div>,
  );
};

function downloadText(filename: string, mime: string, text: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function markdownName(file: CaseFile): string {
  return `${publicSubjectName(file).replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '') || 'case-file'}.md`;
}

function markdownFor(file: CaseFile, conversations: NormalizedConversation[]): string {
  const sources = new Map<string, FootnoteSource>();
  conversations.forEach((conversation, index) => {
    sources.set(conversation.id, { title: conversation.title || `Conversation ${index + 1}`, date: conversation.createdAt });
  });
  for (const item of file.notable) {
    if (!sources.has(item.id)) sources.set(item.id, { title: item.title || 'Source chat', date: null });
  }
  return caseMarkdown(file, sources);
}

function ChangeList({
  title,
  items,
  titles,
  order,
  onOpen,
}: {
  title: string;
  items: { label: string; detail: string; ev: string[]; quote: string | null }[];
  titles: Map<string, string>;
  order: Map<string, number>;
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
}) {
  if (!items.length) return null;
  return (
    <div className="mt-4">
      <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">{title}</h3>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li key={`${title}-${item.label}`} className="text-sm text-foreground">
            {sentenceCase(item.label)}{item.detail ? ` · ${sentenceCase(item.detail)}` : ''}
            <span className="text-muted-foreground">
              <EvidenceChips sources={sourceChips(item.ev, titles, order)} onOpen={(id) => onOpen(id, item.quote, item.label)} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChangesSince({
  file,
  titles,
  order,
  onOpen,
}: {
  file: CaseFile;
  titles: Map<string, string>;
  order: Map<string, number>;
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
}) {
  const changes = file.changes;
  if (!changes) return null;
  return (
    <section className="mb-12 rounded border border-border bg-card p-5" data-testid="what-changed">
      <h2 className="font-display text-3xl text-foreground">What changed since last time</h2>
      <p className="mt-2 text-sm text-muted-foreground">{changes.added} new, {changes.changed} changed, {changes.dropped} dropped.</p>
      <ChangeList title="New people" items={changes.peopleAdded} titles={titles} order={order} onOpen={onOpen} />
      <ChangeList title="Dropped people" items={changes.peopleDropped} titles={titles} order={order} onOpen={onOpen} />
      <ChangeList title="New projects" items={changes.projectsAdded} titles={titles} order={order} onOpen={onOpen} />
      <ChangeList title="New open loops" items={changes.loopsAdded} titles={titles} order={order} onOpen={onOpen} />
      <ChangeList title="Reversed decisions" items={changes.reversals} titles={titles} order={order} onOpen={onOpen} />
      <ChangeList title="Shifted worries" items={changes.worriesShifted} titles={titles} order={order} onOpen={onOpen} />
    </section>
  );
}

function ProviderComparison({
  file,
  titles,
  order,
  onOpen,
}: {
  file: CaseFile;
  titles: Map<string, string>;
  order: Map<string, number>;
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
}) {
  const portraits = file.providers ?? [];
  if (portraits.length < 2) return null;
  return (
    <section className="mb-12" data-testid="provider-comparison">
      <h2 className="font-display text-3xl text-foreground">How you talk to each assistant</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {portraits.map((portrait) => (
          <article key={portrait.provider} className="rounded border border-border bg-card p-4">
            <h3 className="text-lg text-foreground">{providerLabel(portrait.provider)}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{portrait.conversations} chats · {portrait.messages} messages you sent · {portrait.wordsPerMessage} words each · {Math.round(portrait.questionShare * 100)}% questions</p>
            {portrait.topics.map((topic) => (
              <div key={topic.topic} className="text-foreground">
                <p className="mt-3 text-sm">{sentenceCase(topic.topic)}</p>
                <EvidenceChips sources={sourceChips(topic.ev, titles, order)} onOpen={(id) => onOpen(id, null, topic.topic)} />
              </div>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}

function DecisionJournal({
  file,
  titles,
  order,
  onOpen,
}: {
  file: CaseFile;
  titles: Map<string, string>;
  order: Map<string, number>;
  onOpen: (id: string, quote: string | null, label?: string | null) => void;
}) {
  const entries = journalEntries(file);
  if (!entries.length) return null;
  return (
    <section className="mb-12" data-testid="decision-journal">
      <h2 className="font-display text-3xl text-foreground">Decision journal</h2>
      <p className="mt-2 text-sm text-muted-foreground">Decisions, reversals, and contradictions, with the chats they came from.</p>
      <ol className="mt-6 space-y-4">
        {entries.map((entry) => (
          <li key={entry.key} className="rounded border border-border bg-card p-4">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
              {entry.kind === 'reversal' ? 'Reversal' : entry.kind === 'contradiction' ? 'Contradiction' : 'Decision'}
              {entry.date ? ` · ${formatFiledDate(entry.date) || entry.date}` : ''}
            </p>
            <p className="mt-2 text-lg text-foreground">{sentenceCase(entry.title)}</p>
            <p className="mt-1 text-foreground">{sentenceCase(entry.body)}</p>
            {entry.earlier && (
              <p className="mt-2 text-sm text-muted-foreground">Earlier: {sentenceCase(entry.earlier)}</p>
            )}
            {entry.quote && <p className="pull-quote mt-2 text-sm">“{entry.quote}”</p>}
            <div className="text-primary">
              <EvidenceChips sources={sourceChips(entry.ev, titles, order)} onOpen={(id) => onOpen(id, entry.quote, entry.title)} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function originalCardEmpty(id: OriginalId, hydrated: PremiumReportShape, file: CaseFile): boolean {
  if (id === 'fbi') return !hydrated.fbiReport;
  if (id === 'linguistic') return !hydrated.linguisticFingerprint;
  if (id === 'top5') return !hydrated.topInterestingConversations?.length;
  if (id === 'reality') return !hydrated.realityTVPersona;
  if (id === 'mirror') {
    const observation = hydrated.unfilteredMirror?.observation;
    return !observation || observation === EMPTY_RECORD || observation === EMPTY_IN_CHATS;
  }
  if (id === 'pii') return !hydrated.piiSafetyCompass;
  if (id === 'doppelganger') return !hydrated.digitalDoppelganger;
  return file.cardStatus.file === 'not-searched';
}

function extraCardEmpty(file: CaseFile, id: CardId): boolean {
  return file.cardStatus[id] === 'not-searched' || extraFacts(file, id).filter((item) => item.v.trim()).length === 0;
}

function extraFacts(file: CaseFile, id: CardId): Cited[] {
  if (id === 'people') {
    return file.people.map((person) => ({
      v: sentenceCase(person.relationship ? `${person.name} · ${person.relationship}` : person.name),
      conf: person.conf,
      ev: person.ev,
      src: person.src,
      first: person.first,
      last: person.last,
      quote: person.quote,
    }));
  }
  if (id === 'places') return [...file.places, ...file.orgs].map((item) => ({ ...item, v: titleCaseProper(item.v) }));
  if (id === 'timeline') return [...file.timeline, ...file.projects];
  if (id === 'decisions') {
    return file.decisions.map((item) => ({
      ...item,
      v: `${decisionText(item.question, item.v)}${item.reversed ? ` (earlier: ${item.reversed.v})` : ''}`,
    }));
  }
  if (id === 'loops') return file.open_loops;
  if (id === 'mind') return [...file.worries, ...file.beliefs];
  return [];
}

function Tile({
  index, title, subtitle, description, icon: Icon, textColor, borderColor, hoverBorder, quiet, citations, openLabel, onClick,
}: {
  index: number;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  textColor: string;
  borderColor: string;
  hoverBorder: string;
  quiet: boolean;
  citations: number;
  openLabel: string;
  onClick: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.4 }}
      whileHover={quiet ? undefined : { y: -4 }}
      role="button"
      tabIndex={0}
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
      className={`group rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${quiet ? 'cursor-default' : 'cursor-pointer'}`}
      onClick={onClick}
    >
      <Card className={`relative h-full border bg-gradient-to-br from-surface to-card ${borderColor} ${quiet ? 'border-dashed opacity-80' : hoverBorder} shadow-sm transition duration-300 hover:shadow-md`}>
        <CardHeader className="space-y-2 p-5 pb-3">
          <div className="flex items-center gap-2">
            <Icon className={`h-4 w-4 shrink-0 ${textColor}`} />
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{subtitle}</p>
          </div>
          <CardTitle className="font-display text-2xl tracking-tight text-foreground">{title}</CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <p className="mb-4 text-base leading-relaxed text-muted-foreground">{description}</p>
          <div className="flex items-center justify-between gap-3">
            {citations > 0 ? (
              <span className="rounded-sm border border-border bg-inset px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {citations} {citations === 1 ? 'source' : 'sources'}
              </span>
            ) : <span />}
            {openLabel ? (
            <div className="flex items-center gap-1 text-sm font-medium text-primary">
              {openLabel}
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:text-foreground" />
            </div>
            ) : <span className="text-sm text-muted-foreground">Empty</span>}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default ReportView;
