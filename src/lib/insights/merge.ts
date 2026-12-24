import type { NormalizedConversation } from '../conversationParser/types.ts';
import { isEchoedPlaceholder, quoteAppears, SUPPORT_NOTE, toneOk } from './checks.ts';
import { cardStates, QUICK_KINDS, type CardId, type CardState, type DepthId } from './depth.ts';
import type { LocalReport } from './localPass.ts';
import type { Fact, NarrativeDraft } from './schema.ts';
import { combineLedgers, type CostLedger } from './ledger.ts';
import type { CaseChanges, ConversationStamp } from './livingCase.ts';
import type { ProviderPortrait } from './providerPortrait.ts';

export type NarrativeStatus = 'written' | 'templated' | 'not-in-depth' | 'skipped-budget' | 'failed' | 'failed-provider';

export interface Cited {
  v: string;
  conf: number;
  ev: string[];
  src: 'ai' | 'local' | 'ai+local';
  first: string | null;
  last: string | null;
  quote: string | null;
}

export interface PersonRecord extends Cited {
  id: string;
  name: string;
  relationship: string | null;
  mentions: number;
}

export interface Coverage {
  conversations: number;
  planned: number;
  read: number;
  skipped: number;
  batches: number;
  failed: number;
  depth: DepthId;
  partial: boolean;
  partialReason?: string;
  narrative: NarrativeStatus;
  viaProxy: boolean;
  dateRange: { first: string | null; last: string | null };
  topics: { c: string; topic: string }[];
  /** The chats this read planned to send. Retry uses this list, not a fresh depth selection. */
  selectedIds?: string[];
}

export interface CaseFile {
  schema_version: '1.0';
  model: { provider: string; id: string; depth: DepthId };
  coverage: Coverage;
  subject: {
    nameGuess?: Cited;
    location?: Cited;
    occupation?: Cited;
    languages?: Cited;
  };
  people: PersonRecord[];
  places: Cited[];
  orgs: Cited[];
  timeline: Cited[];
  projects: Cited[];
  routines: LocalReport['routines'];
  interests: Cited[];
  beliefs: Cited[];
  worries: Cited[];
  health: Cited[];
  money: Cited[];
  decisions: Array<Cited & { question: string; reversed: { v: string; date: string | null; ev: string[] } | null }>;
  open_loops: Cited[];
  contradictions: Array<{ field: string; earlier: Cited; later: Cited }>;
  exposure: LocalReport['exposure'];
  style: LocalReport['style'];
  styleByMonth?: LocalReport['styleByMonth'];
  usage: LocalReport['usage'];
  notable: Array<LocalReport['notable'][number] & { modelRead: boolean }>;
  narrative: {
    cover: string;
    blurbs: Record<string, string>;
    ev: string[];
    codename: string;
    codename_reason: string;
    archetype: string;
  };
  filedAt?: string;
  /** Unique to this run, so two fallback reports do not share a case number. */
  runId?: string;
  supportNote?: string;
  cardStatus: Record<CardId, CardState>;
  /** Pre-run estimate beside what the provider calls actually used. Never an API key. */
  ledger?: CostLedger;
  /** Ids, message counts, and times for a later export. Not the chat text. */
  lineage?: {
    originFingerprint: string;
    fingerprint: string;
    stamps: ConversationStamp[];
  };
  /** What the latest newer-export update added or dropped. */
  changes?: CaseChanges;
  /** Volume, style, and topics by assistant. */
  providers?: ProviderPortrait[];
}

export function computeConfidence(input: {
  support: number;
  corroborated: boolean;
  recent: boolean;
  hasQuote: boolean;
}): number {
  let score = 0.42 + Math.min(Math.max(input.support, 1), 5) * 0.08;
  if (input.corroborated) score += 0.14;
  if (input.recent) score += 0.08;
  if (input.hasQuote) score += 0.08;
  return Math.round(Math.min(0.97, Math.max(0.2, score)) * 100) / 100;
}

export function isComplete(caseFile: CaseFile): boolean {
  const coverage = caseFile.coverage;
  if (coverage.partial || coverage.failed > 0) return false;
  if (coverage.read !== coverage.planned) return false;
  if (coverage.read + coverage.skipped !== coverage.conversations) return false;
  if (writeUpMissing(coverage.narrative)) return false;
  return coverage.narrative === 'written' || coverage.narrative === 'templated';
}

/** The cover step did not produce a write-up. Quick scan skips it; a failure records why. */
export function writeUpMissing(status: NarrativeStatus): boolean {
  return status === 'not-in-depth' || status === 'failed' || status === 'failed-provider' || status === 'skipped-budget';
}

export function needsWriteUpRetry(file: CaseFile): boolean {
  return writeUpMissing(file.coverage.narrative);
}

/** The cap stopped the read while planned conversations are still unread. */
export function capBlockedUnread(file: CaseFile): boolean {
  if (unreadCount(file) === 0) return false;
  const reason = file.coverage.partialReason ?? '';
  return file.coverage.narrative === 'skipped-budget'
    || reason === 'budget'
    || /token cap|dollar cap|budget cap/i.test(reason);
}

/** One retry action. A write-up-only retry waits until every planned conversation has been read. */
export function reportRetryAction(file: CaseFile): 'continue' | 'unread' | 'write-up' | 'none' {
  if (capBlockedUnread(file)) return 'continue';
  if (unreadCount(file) > 0) return 'unread';
  if (file.coverage.partial && needsWriteUpRetry(file)) return 'write-up';
  return 'none';
}

export function retryActionLabel(file: CaseFile): string | null {
  const action = reportRetryAction(file);
  if (action === 'continue') return 'Clear cap and continue';
  if (action === 'unread') return 'Retry unread conversations';
  if (action === 'write-up' && file.coverage.narrative === 'skipped-budget') return 'Clear cap and retry the write-up';
  if (action === 'write-up') return 'Retry the write-up';
  return null;
}

/** The banner saved with the report. An empty string means the current file has nothing to warn about. */
export function reportBanner(file: CaseFile): string {
  if (!file.coverage.partial) return '';
  return plainPartialDetail(file);
}

export function reportLabel(caseFile: CaseFile): 'Partial' | 'Complete' {
  return isComplete(caseFile) ? 'Complete' : 'Partial';
}

/** What the header should say. A complete read uses one badge at every depth. The detail still says what that depth skipped. */
export function reportStatus(file: CaseFile): { badge: string; detail: string } {
  const read = file.coverage.read;
  const total = file.coverage.conversations;
  const unread = Math.max(0, total - read);
  const reviewed = `${read} of ${total} conversation${total === 1 ? '' : 's'} reviewed`;
  if (!isComplete(file)) {
    return { badge: 'Partial report', detail: `${reviewed} · ${plainPartialDetail(file)}` };
  }
  if (unread > 0 && file.model.depth === 'standard') {
    return { badge: 'Complete report', detail: `${reviewed} · ${unread} skipped in Standard mode` };
  }
  if (unread > 0 && file.model.depth === 'quick') {
    return {
      badge: `Quick scan, ${read} of ${total}`,
      detail: `${reviewed} · ${unread} skipped in Quick scan`,
    };
  }
  if (unread > 0) {
    return { badge: 'Complete report', detail: `${reviewed} · ${unread} not read` };
  }
  return { badge: 'Complete report', detail: reviewed };
}

/** The badge on screen. A fake sample is never labeled like a finished personal read. */
export const WRITE_UP_MISSING = 'The write-up step did not finish for this read.';

export function unreadCount(file: CaseFile): number {
  return Math.max(file.coverage.failed, file.coverage.planned - file.coverage.read, 0);
}

export function plainPartialDetail(file: CaseFile): string {
  const reason = file.coverage.partialReason ?? '';
  const missed = unreadCount(file);
  const noun = `${missed} conversation${missed === 1 ? '' : 's'}`;
  if (missed === 0) {
    if (reason && reason !== 'batch-failed' && reason !== 'server') return reason.endsWith('.') ? reason : `${reason}.`;
    return WRITE_UP_MISSING;
  }
  if (/^the provider /i.test(reason)) return reason.endsWith('.') ? reason : `${reason}.`;
  if (!reason || reason === 'batch-failed' || reason === 'server') {
    return `The provider failed on ${noun} after several retries.`;
  }
  if (reason === 'budget') return 'Stopped because the budget cap was reached.';
  if (reason === 'safety') return 'The provider safety filter blocked a batch.';
  if (reason === 'stopped') return 'The read was stopped before it finished.';
  if (reason === 'verification') return 'The quote check did not finish.';
  if (/^the provider failed on/i.test(reason)) return reason.endsWith('.') ? reason : `${reason}.`;
  return `Stopped early (${reason}). This is not a finished pass.`;
}

export function providerFailureDetail(kind: 'rate' | 'server' | 'timeout' | 'other', count: number): string {
  const noun = `${count} conversation${count === 1 ? '' : 's'}`;
  if (kind === 'rate') {
    return `The provider kept rate-limiting (429) on ${noun} after several retries. Wait a few minutes, or check the provider quota, then try again.`;
  }
  if (kind === 'timeout') {
    return `The provider did not answer in time on ${noun} after several retries.`;
  }
  if (kind === 'server') {
    return `The provider was busy (503) on ${noun} after several retries. Wait a few minutes and try again.`;
  }
  return `The provider failed on ${noun} after several retries.`;
}

export function displayBadge(file: CaseFile, demo = false): string {
  if (demo) return 'Sample dossier';
  return reportStatus(file).badge;
}

export function savedModelLabel(provider: string | null | undefined, modelId: string | null | undefined): string {
  const source = provider?.trim() ?? '';
  const model = modelId?.trim() ?? '';
  if (!source) return model;
  if (!model) return source;
  if (model.toLowerCase().startsWith(source.toLowerCase())) return model;
  return `${source} ${model}`;
}

export function decisionText(question: string, value: string): string {
  const q = question.trim();
  const v = value.trim();
  if (!v) return q;
  if (!q || q.toLowerCase() === v.toLowerCase()) return v;
  return `${q}: ${v}`;
}

const JOB_TITLE = /\b(strategist|engineer|manager|analyst|consultant|director|founder|executive|specialist|coordinator|recruiter|accountant|attorney|lawyer|physician|developer|designer|marketer|officer|supervisor|administrator|career)\b/i;

export function finalizeCoverage(coverage: Omit<Coverage, 'partial'> & { partial?: boolean; partialReason?: string }): Coverage {
  const forced =
    Boolean(coverage.partial) ||
    coverage.failed > 0 ||
    coverage.read !== coverage.planned ||
    coverage.read + coverage.skipped !== coverage.conversations ||
    coverage.narrative === 'skipped-budget' ||
    coverage.narrative === 'failed' ||
    coverage.narrative === 'failed-provider' ||
    coverage.narrative === 'not-in-depth';
  return { ...coverage, partial: forced };
}

function depthLabel(depth: DepthId): string {
  if (depth === 'quick') return 'Quick scan';
  if (depth === 'standard') return 'Standard';
  if (depth === 'deep') return 'Deep';
  return 'Forensic';
}

export const NEUTRAL_CODENAME = 'Open notebook';
export const NEUTRAL_CODENAME_REASON = 'A name for this case file.';

const INTERNAL_CODENAME_REASON = /not a fact copied from one chat|not a claim taken from one chat|short name for this file|plain name for this case file/i;

const PLACEHOLDER_COPY = /^(open notebook|cast as open notebook|a name for this case file\.?)$/i;

/** Saved reports may still carry the internal fallback. Show an honest empty state instead. */
export function isPlaceholderCopy(value: string | null | undefined): boolean {
  const text = (value ?? '').trim();
  if (!text) return true;
  if (PLACEHOLDER_COPY.test(text)) return true;
  return INTERNAL_CODENAME_REASON.test(text);
}

export function publicCodenameReason(reason: string): string {
  const text = reason.trim();
  if (isPlaceholderCopy(text)) return WRITE_UP_MISSING;
  return text;
}

export function publicArchetype(value: string): string {
  const text = value.trim();
  if (isPlaceholderCopy(text)) return '';
  return text;
}

const SMALL_TITLE_WORDS = new Set(['a', 'an', 'and', 'or', 'the', 'of', 'for', 'to', 'in', 'on']);

/** One title style: small words stay lower case, except at the start or the end. */
export function normalizeTitleCase(value: string): string {
  const words = value.trim().split(/\s+/).filter(Boolean);
  return words.map((word, index) => {
    const lower = word.toLowerCase();
    const edge = index === 0 || index === words.length - 1;
    if (!edge && SMALL_TITLE_WORDS.has(lower)) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(' ');
}

export function settleArchetype(draft: string | undefined, codename: string, banned: string[]): string {
  const foldedBan = banned.map((item) => item.trim().toLowerCase()).filter((item) => item.length > 2);
  const leaks = (value: string) => foldedBan.some((item) => value.toLowerCase().includes(item));
  const text = draft?.trim() ?? '';
  const words = text.split(/\s+/).filter(Boolean);
  const ok = words.length >= 3
    && words.length <= 8
    && text.length <= 80
    && !leaks(text)
    && !/[@\d]/.test(text)
    && !JOB_TITLE.test(text)
    && !isEchoedPlaceholder(text)
    && toneOk(text);
  if (ok) return text;
  const alias = normalizeTitleCase(codename.trim() || NEUTRAL_CODENAME);
  return `Cast as ${alias}`;
}

export function settleCodename(
  draft: { codename?: string; codename_reason?: string } | null | undefined,
  banned: string[],
): { codename: string; codename_reason: string } {
  const foldedBan = banned.map((item) => item.trim().toLowerCase()).filter((item) => item.length > 2);
  const leaks = (value: string) => foldedBan.some((item) => value.toLowerCase().includes(item));
  const name = draft?.codename?.trim() ?? '';
  const words = name.split(/\s+/).filter(Boolean);
  const nameOk = words.length >= 2
    && words.length <= 4
    && !leaks(name)
    && !/[@\d]/.test(name)
    && toneOk(name);
  const reason = draft?.codename_reason?.trim() ?? '';
  const reasonOk = reason.length >= 24
    && reason.length <= 220
    && reason !== name
    && !leaks(reason)
    && toneOk(reason);
  return {
    codename: nameOk ? normalizeTitleCase(name) : NEUTRAL_CODENAME,
    codename_reason: nameOk && reasonOk ? reason : NEUTRAL_CODENAME_REASON,
  };
}

export function templateCover(input: {
  depth: DepthId;
  provider: string;
  model: string;
  read: number;
  conversations: number;
  skipped: number;
}): string {
  const scope =
    input.depth === 'forensic'
      ? 'full threads'
      : input.depth === 'quick'
        ? 'a sample of user turns'
        : 'user turns';
  const skipped =
    input.skipped > 0 ? ` ${input.skipped} conversations were not sent at this depth.` : '';
  return `This ${depthLabel(input.depth)} read used your ${input.provider} key and ${input.model}. It looked at ${scope} in ${input.read} of ${input.conversations} conversations.${skipped}`;
}

function norm(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function recentEnough(date: string | null, newest: string | null): boolean {
  if (!date || !newest) return false;
  const fact = Date.parse(date.length === 7 ? `${date}-01` : date);
  const end = Date.parse(newest);
  if (Number.isNaN(fact) || Number.isNaN(end)) return false;
  return end - fact < 1000 * 60 * 60 * 24 * 540;
}

function citeGroup(facts: Fact[], newest: string | null, corroborated: boolean): Cited {
  const ev = [...new Set(facts.map((fact) => fact.c))];
  const dates = facts.map((fact) => fact.t).filter((date): date is string => Boolean(date)).sort();
  const quote = facts.find((fact) => fact.q)?.q ?? null;
  return {
    v: facts[0].v,
    conf: computeConfidence({
      support: ev.length,
      corroborated,
      recent: dates.some((date) => recentEnough(date, newest)) || recentEnough(facts[0].t, newest),
      hasQuote: Boolean(quote),
    }),
    ev,
    src: corroborated ? 'ai+local' : 'ai',
    first: dates[0] ?? null,
    last: dates[dates.length - 1] ?? null,
    quote,
  };
}

function groupByValue(facts: Fact[]): Fact[][] {
  const map = new Map<string, Fact[]>();
  for (const fact of facts) {
    const key = norm(fact.v);
    const list = map.get(key) ?? [];
    list.push(fact);
    map.set(key, list);
  }
  return [...map.values()];
}

function quoteInConversations(conversations: NormalizedConversation[], ev: string[], label: string): string | null {
  const needle = label.trim();
  if (needle.length < 2) return null;
  const byId = new Map(conversations.map((conversation) => [conversation.id, conversation]));
  const pattern = new RegExp(`\\b${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  for (const id of ev) {
    const conversation = byId.get(id);
    if (!conversation) continue;
    for (const message of conversation.messages) {
      const match = pattern.exec(message.text);
      if (match?.[0]) return match[0];
    }
  }
  return null;
}

function localCited(value: string, ev: string[], newest: string | null, quote: string | null = null): Cited {
  return {
    v: value,
    conf: computeConfidence({ support: Math.max(1, ev.length), corroborated: true, recent: recentEnough(newest, newest), hasQuote: Boolean(quote) }),
    ev,
    src: 'local',
    first: null,
    last: null,
    quote,
  };
}

export function buildCaseFile(input: {
  conversations: NormalizedConversation[];
  local: LocalReport;
  depth: DepthId;
  provider: string;
  model: string;
  facts: Fact[];
  topics: { c: string; topic: string }[];
  plannedIds: string[];
  skippedIds: string[];
  failedIds: string[];
  batches: number;
  narrative: NarrativeDraft | null;
  narrativeStatus: NarrativeStatus;
  viaProxy: boolean;
  partialReason?: string;
  ledger?: CostLedger;
}): CaseFile {
  const byId = new Map(input.conversations.map((conversation) => [conversation.id, conversation]));
  const known = new Set(byId.keys());
  const readIds = new Set<string>();
  const kept: Fact[] = [];
  for (const fact of input.facts) {
    if (!known.has(fact.c)) continue;
    if (input.depth === 'quick' && !QUICK_KINDS.has(fact.k)) continue;
    const conversation = byId.get(fact.c);
    if (!conversation) continue;
    const userText = conversation.messages.filter((message) => message.role === 'user').map((message) => message.text).join('\n');
    const assistantText = conversation.messages.filter((message) => message.role === 'assistant').map((message) => message.text).join('\n');
    const sources = input.depth === 'forensic' ? [userText, assistantText] : [userText];
    if (!quoteAppears(fact.q, sources)) continue;
    if (fact.q && /\b(hopeless|suicid|self[- ]harm|kill myself)\b/i.test(fact.q)) continue;
    if (isEchoedPlaceholder(fact.v) || isEchoedPlaceholder(fact.d) || isEchoedPlaceholder(fact.q)) continue;
    kept.push(fact);
    readIds.add(fact.c);
  }
  for (const topic of input.topics) {
    if (known.has(topic.c) && input.plannedIds.includes(topic.c) && !input.failedIds.includes(topic.c)) readIds.add(topic.c);
  }
  const planned = new Set(input.plannedIds);
  const read = [...readIds].filter((id) => planned.has(id) && !input.failedIds.includes(id));
  const localPeople = new Map<string, string[]>();
  const localPlaces = new Map<string, string[]>();
  for (const item of input.local.conversations) {
    for (const person of item.people) {
      const list = localPeople.get(norm(person)) ?? [];
      list.push(item.id);
      localPeople.set(norm(person), list);
    }
    for (const place of item.places) {
      const list = localPlaces.get(norm(place)) ?? [];
      list.push(item.id);
      localPlaces.set(norm(place), list);
    }
  }

  const peopleFacts = kept.filter((fact) => fact.k === 'person' || fact.k === 'relationship');
  const peopleFromAi = groupByValue(peopleFacts).map((group, index) => {
    const cited = citeGroup(group, input.local.lastAt, localPeople.has(norm(group[0].v)));
    const relationship = group.find((fact) => fact.k === 'relationship' || /sister|brother|mother|father|partner|friend|spouse|wife|husband|kid|son|daughter/i.test(fact.d ?? ''))?.d ?? null;
    const localEv = localPeople.get(norm(group[0].v)) ?? [];
    return {
      ...cited,
      ev: [...new Set([...cited.ev, ...localEv])],
      src: localEv.length ? 'ai+local' as const : cited.src,
      id: `p${index + 1}`,
      name: group[0].v,
      relationship,
      mentions: cited.ev.length + localEv.length,
    };
  });
  const aiNames = new Set(peopleFromAi.map((person) => norm(person.name)));
  const peopleLocalOnly: PersonRecord[] = [];
  let localIndex = peopleFromAi.length;
  for (const [name, ev] of localPeople) {
    if (aiNames.has(name)) continue;
    localIndex += 1;
    const display = input.local.conversations.flatMap((item) => item.people).find((person) => norm(person) === name) ?? name;
    const localEv = [...new Set(ev)];
    peopleLocalOnly.push({
      ...localCited(display, localEv, input.local.lastAt, quoteInConversations(input.conversations, localEv, display)),
      id: `p${localIndex}`,
      name: display,
      relationship: null,
      mentions: ev.length,
    });
  }

  const ofKind = (kind: Fact['k'], corroborate?: (value: string) => boolean) =>
    groupByValue(kept.filter((fact) => fact.k === kind)).map((group) =>
      citeGroup(group, input.local.lastAt, corroborate ? corroborate(group[0].v) : false),
    );

  const selfFacts = kept.filter((fact) => fact.k === 'self');
  const subjectField = (field: string): Cited | undefined => {
    const matching = selfFacts.filter((fact) => (fact.d ?? '').toLowerCase().includes(field));
    if (!matching.length) return undefined;
    return citeGroup(matching, input.local.lastAt, false);
  };

  const decisionGroups = new Map<string, Fact[]>();
  for (const fact of kept.filter((item) => item.k === 'decision')) {
    const key = norm(fact.d || fact.v);
    const list = decisionGroups.get(key) ?? [];
    list.push(fact);
    decisionGroups.set(key, list);
  }
  const decisions = [...decisionGroups.values()].map((group) => {
    const ordered = [...group].sort((a, b) => (a.t ?? '').localeCompare(b.t ?? ''));
    const latest = ordered[ordered.length - 1];
    const earlier = ordered.length > 1 ? ordered[0] : null;
    const cited = citeGroup([latest], input.local.lastAt, false);
    return {
      ...cited,
      question: latest.d || latest.v,
      reversed: earlier && norm(earlier.v) !== norm(latest.v)
        ? { v: earlier.v, date: latest.t, ev: [latest.c] }
        : null,
    };
  });

  const contradictions: CaseFile['contradictions'] = [];
  const locationValues = selfFacts.filter((fact) => (fact.d ?? '').toLowerCase().includes('location'));
  if (new Set(locationValues.map((fact) => norm(fact.v))).size > 1) {
    const ordered = [...locationValues].sort((a, b) => (a.t ?? '').localeCompare(b.t ?? ''));
    contradictions.push({
      field: 'location',
      earlier: citeGroup([ordered[0]], input.local.lastAt, false),
      later: citeGroup([ordered[ordered.length - 1]], input.local.lastAt, false),
    });
  }

  const coverSource = input.narrative && toneOk(input.narrative.cover) && !isEchoedPlaceholder(input.narrative.cover)
    ? input.narrative.cover
    : null;
  const narrativeStatus: NarrativeStatus = input.narrativeStatus === 'written' && !coverSource ? 'templated' : input.narrativeStatus;
  const cover = coverSource ?? templateCover({
    depth: input.depth,
    provider: input.provider,
    model: input.model,
    read: read.length,
    conversations: input.conversations.length,
    skipped: input.skippedIds.length,
  });
  const blurbs = coverSource && input.narrative ? input.narrative.blurbs : {};
  const safeBlurbs: Record<string, string> = {};
  for (const [key, value] of Object.entries(blurbs)) {
    if (toneOk(value) && !isEchoedPlaceholder(value)) safeBlurbs[key] = value;
  }

  const coverage = finalizeCoverage({
    conversations: input.conversations.length,
    planned: input.plannedIds.length,
    read: read.length,
    skipped: input.skippedIds.length,
    batches: input.batches,
    failed: input.failedIds.length,
    depth: input.depth,
    narrative: narrativeStatus,
    viaProxy: input.viaProxy,
    partial: Boolean(input.partialReason),
    partialReason: input.partialReason,
    selectedIds: input.plannedIds,
    dateRange: { first: input.local.firstAt, last: input.local.lastAt },
    topics: input.topics.filter((topic) => read.includes(topic.c)),
  });

  const modelRead = new Set(read);
  const banned = [
    ...input.local.exposure.emails,
    ...input.local.exposure.phones,
    ...input.local.conversations.flatMap((item) => [...item.people, ...item.places, ...item.orgs]),
    ...kept.map((fact) => fact.v),
  ];
  const alias = settleCodename(input.narrative, banned);
  return {
    schema_version: '1.0',
    model: { provider: input.provider, id: input.model, depth: input.depth },
    filedAt: new Date().toISOString(),
    runId: crypto.randomUUID(),
    coverage,
    subject: {
      nameGuess: subjectField('name'),
      location: subjectField('location'),
      occupation: subjectField('occupation') ?? subjectField('job'),
      languages: subjectField('language'),
    },
    people: [...peopleFromAi, ...peopleLocalOnly],
    places: ofKind('place', (value) => localPlaces.has(norm(value))),
    orgs: ofKind('org'),
    timeline: ofKind('event'),
    projects: ofKind('project'),
    routines: input.local.routines,
    interests: ofKind('interest'),
    beliefs: ofKind('belief'),
    worries: [...ofKind('worry'), ...ofKind('emotion')],
    health: ofKind('health'),
    money: ofKind('money'),
    decisions,
    open_loops: ofKind('loop'),
    contradictions,
    exposure: input.local.exposure,
    style: input.local.style,
    styleByMonth: input.local.styleByMonth,
    usage: input.local.usage,
    notable: input.local.notable.map((item) => ({ ...item, modelRead: modelRead.has(item.id) })),
    narrative: {
      cover,
      blurbs: safeBlurbs,
      ev: input.narrative?.ev ?? read.slice(0, 5),
      ...alias,
      archetype: settleArchetype(
        input.narrative && !isEchoedPlaceholder(input.narrative.archetype) ? input.narrative.archetype : undefined,
        alias.codename,
        banned,
      ),
    },
    supportNote: input.local.distress ? SUPPORT_NOTE : undefined,
    ...(input.ledger ? { ledger: input.ledger } : {}),
    cardStatus: coverage.partial
      ? (Object.fromEntries(Object.entries(cardStates(input.depth)).map(([id, state]) => [id, state === 'ready' ? 'partial' : state])) as Record<CardId, CardState>)
      : cardStates(input.depth),
  };
}

function unionBy<T>(current: T[], extra: T[], key: (item: T) => string): T[] {
  const seen = new Set(current.map((item) => key(item)));
  return [...current, ...extra.filter((item) => {
    const id = key(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  })];
}

function coverWithCounts(cover: string, read: number, total: number): string {
  if (!/It looked at /.test(cover)) return cover;
  return cover.replace(/in \d+ of \d+ conversations/, `in ${read} of ${total} conversations`);
}

/** Fold a retry of the unread chats into the report already on screen. */
export function mergeCaseFiles(base: CaseFile, extra: CaseFile): CaseFile {
  const topics = unionBy(base.coverage.topics, extra.coverage.topics, (item) => item.c);
  const read = Math.min(base.coverage.conversations, Math.max(topics.length, extra.coverage.read, base.coverage.read));
  const failed = extra.coverage.failed;
  const chatsDone = failed === 0 && read >= base.coverage.planned;
  const budgetStop = extra.coverage.narrative === 'skipped-budget';
  const narrativeStatus: NarrativeStatus = budgetStop
    ? 'skipped-budget'
    : chatsDone && (extra.coverage.narrative === 'written' || extra.coverage.narrative === 'templated')
      ? extra.coverage.narrative
      : chatsDone && (extra.coverage.narrative === 'failed-provider' || extra.coverage.narrative === 'failed' || extra.coverage.narrative === 'not-in-depth')
        ? extra.coverage.narrative
        : chatsDone
          ? 'templated'
          : extra.coverage.narrative;
  const missed = Math.max(failed, base.coverage.planned - read, 0);
  const partialReason = missed > 0
    ? (extra.coverage.partialReason && !/failed on 0/i.test(extra.coverage.partialReason) ? extra.coverage.partialReason : `The provider failed on ${missed} conversation${missed === 1 ? '' : 's'} after several retries.`)
    : narrativeStatus === 'skipped-budget'
      ? (extra.coverage.partialReason && /cap|budget/i.test(extra.coverage.partialReason) ? extra.coverage.partialReason : 'The write-up was skipped because the budget cap was reached. Clear the cap and retry the write-up.')
      : narrativeStatus === 'failed-provider' || narrativeStatus === 'failed'
        ? (extra.coverage.partialReason && /write-up|did not answer|rate-limiting|busy \(/i.test(extra.coverage.partialReason)
          ? extra.coverage.partialReason
          : WRITE_UP_MISSING)
        : narrativeStatus === 'not-in-depth'
          ? 'The write-up step did not run for this Quick scan.'
          : undefined;
  const coverage = finalizeCoverage({
    ...base.coverage,
    read,
    failed,
    batches: base.coverage.batches + extra.coverage.batches,
    narrative: narrativeStatus,
    topics,
    partial: false,
    partialReason,
  });
  const written = extra.coverage.narrative === 'written' && extra.narrative.cover && !/It looked at /.test(extra.narrative.cover);
  const narrative = written
    ? extra.narrative
    : {
      ...base.narrative,
      cover: coverWithCounts(base.narrative.cover, read, base.coverage.conversations),
    };
  const cardStatus = coverage.partial
    ? (Object.fromEntries(Object.entries(cardStates(base.model.depth)).map(([id, state]) => [id, state === 'ready' ? 'partial' : state])) as Record<CardId, CardState>)
    : cardStates(base.model.depth);
  return {
    ...base,
    runId: base.runId,
    filedAt: base.filedAt,
    coverage: {
      ...coverage,
      selectedIds: base.coverage.selectedIds?.length ? base.coverage.selectedIds : extra.coverage.selectedIds,
      partialReason: coverage.partial ? partialReason : undefined,
    },
    narrative,
    cardStatus,
    people: unionBy(base.people, extra.people, (item) => item.name.trim().toLowerCase()),
    places: unionBy(base.places, extra.places, (item) => item.v.trim().toLowerCase()),
    orgs: unionBy(base.orgs, extra.orgs, (item) => item.v.trim().toLowerCase()),
    timeline: unionBy(base.timeline, extra.timeline, (item) => item.v.trim().toLowerCase()),
    projects: unionBy(base.projects, extra.projects, (item) => item.v.trim().toLowerCase()),
    interests: unionBy(base.interests, extra.interests, (item) => item.v.trim().toLowerCase()),
    beliefs: unionBy(base.beliefs, extra.beliefs, (item) => item.v.trim().toLowerCase()),
    worries: unionBy(base.worries, extra.worries, (item) => item.v.trim().toLowerCase()),
    health: unionBy(base.health, extra.health, (item) => item.v.trim().toLowerCase()),
    money: unionBy(base.money, extra.money, (item) => item.v.trim().toLowerCase()),
    decisions: unionBy(base.decisions, extra.decisions, (item) => item.v.trim().toLowerCase()),
    open_loops: unionBy(base.open_loops, extra.open_loops, (item) => item.v.trim().toLowerCase()),
    notable: base.notable.map((item) => {
      const updated = extra.notable.find((next) => next.id === item.id);
      return updated?.modelRead ? { ...item, modelRead: true } : item;
    }),
    ledger: combineLedgers(base.ledger, extra.ledger),
  };
}

export function applyNarrativeResult(
  file: CaseFile,
  draft: { cover?: string; blurbs?: Record<string, string>; codename?: string; codename_reason?: string; archetype?: string } | null,
  status: NarrativeStatus,
  reason?: string,
): CaseFile {
  const missed = unreadCount(file);
  const written = missed > 0
    ? false
    : status === 'written' && Boolean(draft?.cover) && !/It looked at /.test(draft?.cover ?? '');
  const narrative = written && draft
    ? {
      ...file.narrative,
      cover: draft.cover ?? file.narrative.cover,
      blurbs: draft.blurbs ?? file.narrative.blurbs,
      codename: draft.codename?.trim() || file.narrative.codename,
      codename_reason: draft.codename_reason?.trim() || file.narrative.codename_reason,
      archetype: draft.archetype?.trim() || file.narrative.archetype,
    }
    : file.narrative;
  const kept = file.coverage.partialReason;
  const narrativeStatus: NarrativeStatus = written
    ? 'written'
    : missed > 0
      ? file.coverage.narrative
      : status === 'written'
        ? 'failed'
        : status;
  const partialReason = missed > 0
    ? (kept && kept !== 'budget' ? kept : 'budget')
    : written
      ? undefined
      : narrativeStatus === 'skipped-budget'
        ? (reason && /cap|budget/i.test(reason) ? reason : 'The write-up was skipped because the budget cap was reached. Clear the cap and retry the write-up.')
        : narrativeStatus === 'failed-provider' || narrativeStatus === 'failed'
          ? (reason || WRITE_UP_MISSING)
          : undefined;
  const coverage = finalizeCoverage({
    ...file.coverage,
    narrative: narrativeStatus,
    partial: false,
    partialReason,
  });
  const cardStatus = coverage.partial
    ? (Object.fromEntries(Object.entries(cardStates(file.model.depth)).map(([id, state]) => [id, state === 'ready' ? 'partial' : state])) as Record<CardId, CardState>)
    : cardStates(file.model.depth);
  return {
    ...file,
    narrative,
    coverage: { ...coverage, partialReason: coverage.partial ? partialReason : undefined },
    cardStatus,
  };
}
