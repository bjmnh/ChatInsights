import type { NormalizedConversation } from '../conversationParser/types.ts';
import { compactFacts, retrieveChats } from './askCase.ts';
import type { CaseFile } from './merge.ts';

export const SEMANTIC_MODEL = 'Xenova/all-MiniLM-L6-v2';
export const SEMANTIC_MODEL_LABEL = '~22 MB on-device model';

export interface SearchChunk {
  conversationId: string;
  title: string;
  date: string | null;
  text: string;
  fingerprint: string;
}

export interface SearchHit {
  id: string;
  title: string;
  date: string | null;
  snippet: string;
  quote: string | null;
  score: number;
  badge: string;
  kind: 'chat' | 'fact';
  typeLabel?: string;
}

const FACT_TYPE_LABEL: Record<string, string> = {
  person: 'Person',
  decision: 'Decision',
  project: 'Project',
  loop: 'Open question',
  worry: 'Worry',
  interest: 'Interest',
  belief: 'Belief',
  money: 'Money',
  health: 'Health',
  place: 'Place',
  topic: 'Topic',
};

function conversationDate(conversations: NormalizedConversation[], id: string | undefined): string | null {
  if (!id) return null;
  return conversations.find((conversation) => conversation.id === id)?.createdAt ?? null;
}

function factTitle(kind: string, text: string): string {
  if (kind === 'person') return text.replace(/\s*\(.*\)\s*$/, '').trim() || text;
  return text;
}

export interface SemanticProgress {
  phase: 'download' | 'index' | 'ready' | 'error';
  message: string;
  done?: number;
  total?: number;
}

export type Embedder = (texts: string[]) => Promise<number[][]>;

export interface EmbeddingRecord {
  fingerprint: string;
  conversationId: string;
  chunks: { text: string; vector: number[] }[];
}

export interface EmbeddingStore {
  get(fingerprint: string): Promise<EmbeddingRecord | null>;
  put(record: EmbeddingRecord): Promise<void>;
}

const CHUNK_SIZE = 420;
const CHUNK_OVERLAP = 60;

let embedder: Embedder | null = null;
let embedderFactory: ((onProgress?: (progress: SemanticProgress) => void) => Promise<Embedder>) | null = null;
let indexReady = false;
let indexed = new Map<string, EmbeddingRecord>();

export function cosineSimilarity(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (!n) return 0;
  let dot = 0;
  let left = 0;
  let right = 0;
  for (let i = 0; i < n; i += 1) {
    dot += a[i] * b[i];
    left += a[i] * a[i];
    right += b[i] * b[i];
  }
  if (!left || !right) return 0;
  return dot / (Math.sqrt(left) * Math.sqrt(right));
}

export function conversationFingerprint(conversation: NormalizedConversation): string {
  const body = conversation.messages.map((message) => `${message.role}:${message.text}`).join('\n');
  let hash = 2166136261;
  const source = `${conversation.id}\n${conversation.title}\n${body}`;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${conversation.id}:${(hash >>> 0).toString(16)}`;
}

export function chunkText(text: string, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= size) return [clean];
  const chunks: string[] = [];
  for (let start = 0; start < clean.length; start += size - overlap) {
    chunks.push(clean.slice(start, start + size));
    if (start + size >= clean.length) break;
  }
  return chunks;
}

export function chunkConversation(conversation: NormalizedConversation): SearchChunk[] {
  const fingerprint = conversationFingerprint(conversation);
  const date = conversation.createdAt || conversation.messages.find((message) => message.timestamp)?.timestamp || null;
  const chunks: SearchChunk[] = [];
  for (const message of conversation.messages) {
    if (message.role !== 'user' && message.role !== 'assistant') continue;
    for (const text of chunkText(`${message.role}: ${message.text}`)) {
      chunks.push({
        conversationId: conversation.id,
        title: conversation.title || 'Source chat',
        date,
        text,
        fingerprint,
      });
    }
  }
  if (!chunks.length && conversation.title) {
    chunks.push({ conversationId: conversation.id, title: conversation.title, date, text: conversation.title, fingerprint });
  }
  return chunks;
}

function termsOf(query: string): string[] {
  return query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2);
}

export function keywordScore(query: string, text: string): number {
  const terms = termsOf(query);
  if (!terms.length) return 0;
  const hay = text.toLowerCase();
  return terms.reduce((sum, term) => sum + (hay.includes(term) ? 1 : 0), 0) / terms.length;
}

function snippetAround(text: string, query: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const terms = termsOf(query);
  const lower = clean.toLowerCase();
  const at = terms.map((term) => lower.indexOf(term)).find((index) => index >= 0) ?? 0;
  const start = Math.max(0, at - 40);
  return `${start > 0 ? '…' : ''}${clean.slice(start, start + 160)}${start + 160 < clean.length ? '…' : ''}`;
}

export function keywordSearch(
  query: string,
  conversations: NormalizedConversation[],
  file?: CaseFile,
  limit = 8,
): SearchHit[] {
  const needle = query.trim();
  if (!needle) return [];
  const hits: SearchHit[] = [];
  for (const conversation of conversations) {
    const body = [conversation.title, ...conversation.messages.map((message) => message.text)].join('\n');
    const score = keywordScore(needle, body);
    if (score <= 0) continue;
    const match = conversation.messages.find((message) => keywordScore(needle, message.text) > 0);
    hits.push({
      id: conversation.id,
      title: conversation.title || 'Source chat',
      date: conversation.createdAt,
      snippet: snippetAround(match?.text || conversation.title, needle),
      quote: match?.text.slice(0, 180) || null,
      score,
      badge: 'Keyword',
      kind: 'chat',
    });
  }
  if (file) {
    for (const fact of compactFacts(file)) {
      const score = keywordScore(needle, `${fact.text} ${fact.quote ?? ''}`);
      if (score <= 0) continue;
      const citedId = fact.ev[0];
      hits.push({
        id: citedId || `fact-${fact.n}`,
        title: factTitle(fact.kind, fact.text),
        date: conversationDate(conversations, citedId) || fact.month,
        snippet: fact.quote || fact.text,
        quote: fact.quote,
        score: score * 0.9,
        badge: 'Case file',
        kind: 'fact',
        typeLabel: FACT_TYPE_LABEL[fact.kind] || fact.kind,
      });
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}

export function hybridRank(
  query: string,
  queryVector: number[],
  records: EmbeddingRecord[],
  conversations: NormalizedConversation[],
  limit = 8,
): SearchHit[] {
  const byId = new Map(conversations.map((conversation) => [conversation.id, conversation]));
  const hits: SearchHit[] = [];
  for (const record of records) {
    const conversation = byId.get(record.conversationId);
    if (!conversation) continue;
    let best = { score: -1, text: conversation.title };
    for (const chunk of record.chunks) {
      const semantic = cosineSimilarity(queryVector, chunk.vector);
      const boost = keywordScore(query, chunk.text) * 0.25;
      const score = semantic + boost;
      if (score > best.score) best = { score, text: chunk.text };
    }
    if (best.score < 0.28 && keywordScore(query, best.text) === 0) continue;
    hits.push({
      id: conversation.id,
      title: conversation.title || 'Source chat',
      date: conversation.createdAt,
      snippet: snippetAround(best.text, query),
      quote: best.text.replace(/^(user|assistant):\s*/i, '').slice(0, 180),
      score: best.score,
      badge: `Meaning ${Math.round(Math.max(0, Math.min(1, best.score)) * 100)}%`,
      kind: 'chat',
    });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}

export function semanticIndexReady(): boolean {
  return indexReady && Boolean(embedder);
}

export function setEmbedderFactory(factory: ((onProgress?: (progress: SemanticProgress) => void) => Promise<Embedder>) | null): void {
  embedderFactory = factory;
  embedder = null;
  indexReady = false;
  indexed = new Map();
}

async function defaultFactory(onProgress?: (progress: SemanticProgress) => void): Promise<Embedder> {
  onProgress?.({ phase: 'download', message: 'Downloading the on-device search model…' });
  const transformers = await import('@huggingface/transformers');
  transformers.env.allowLocalModels = false;
  if (transformers.env.backends.onnx.wasm) {
    transformers.env.backends.onnx.wasm.wasmPaths = {
      wasm: '/ort/ort-wasm-simd-threaded.asyncify.wasm',
      mjs: '/ort/ort-wasm-simd-threaded.asyncify.mjs',
    };
  }
  const extractor = await transformers.pipeline('feature-extraction', SEMANTIC_MODEL, {
    dtype: 'q8',
    progress_callback: (event: { status?: string; progress?: number; file?: string }) => {
      const pct = typeof event.progress === 'number' ? ` ${Math.round(event.progress)}%` : '';
      onProgress?.({ phase: 'download', message: `Downloading the on-device search model${pct}` });
    },
  });
  return async (texts: string[]) => {
    const vectors: number[][] = [];
    for (const text of texts) {
      const output = await extractor(text, { pooling: 'mean', normalize: true });
      vectors.push(Array.from(output.data as Float32Array));
    }
    return vectors;
  };
}

export async function enableSemanticSearch(
  conversations: NormalizedConversation[],
  store: EmbeddingStore,
  onProgress?: (progress: SemanticProgress) => void,
): Promise<boolean> {
  try {
    embedder = await (embedderFactory ?? defaultFactory)(onProgress);
    onProgress?.({ phase: 'index', message: `Indexing ${conversations.length} conversations on this device…`, done: 0, total: conversations.length });
    const next = new Map<string, EmbeddingRecord>();
    for (let i = 0; i < conversations.length; i += 1) {
      const conversation = conversations[i];
      const fingerprint = conversationFingerprint(conversation);
      const cached = await store.get(fingerprint);
      if (cached?.chunks.length) {
        next.set(conversation.id, cached);
      } else {
        const chunks = chunkConversation(conversation);
        const vectors = chunks.length ? await embedder(chunks.map((chunk) => chunk.text)) : [];
        const record: EmbeddingRecord = {
          fingerprint,
          conversationId: conversation.id,
          chunks: chunks.map((chunk, index) => ({ text: chunk.text, vector: vectors[index] ?? [] })),
        };
        await store.put(record);
        next.set(conversation.id, record);
      }
      onProgress?.({
        phase: 'index',
        message: `Indexing ${conversations.length} conversations on this device…`,
        done: i + 1,
        total: conversations.length,
      });
    }
    indexed = next;
    indexReady = true;
    onProgress?.({ phase: 'ready', message: 'Search by meaning is ready on this device.' });
    return true;
  } catch {
    embedder = null;
    indexReady = false;
    onProgress?.({ phase: 'error', message: 'Search by meaning could not start. Keyword search still works.' });
    return false;
  }
}

export async function searchChats(
  query: string,
  conversations: NormalizedConversation[],
  file?: CaseFile,
): Promise<SearchHit[]> {
  const keyword = keywordSearch(query, conversations, file);
  if (!semanticIndexReady() || !embedder || !query.trim() || !conversations.length) return keyword;
  try {
    const [queryVector] = await embedder([query]);
    const semantic = hybridRank(query, queryVector ?? [], [...indexed.values()], conversations);
    const facts = keyword.filter((hit) => hit.kind === 'fact');
    const seen = new Set(semantic.map((hit) => hit.id));
    const extras = keyword.filter((hit) => hit.kind === 'chat' && !seen.has(hit.id));
    return [...semantic, ...facts, ...extras].slice(0, 8);
  } catch {
    return keyword;
  }
}

export async function retrieveChatsForAsk(conversations: NormalizedConversation[], question: string, limit = 3): Promise<string> {
  if (!semanticIndexReady()) return retrieveChats(conversations, question, limit);
  const hits = await searchChats(question, conversations);
  const picked = hits.filter((hit) => hit.kind === 'chat').slice(0, limit);
  if (!picked.length) return retrieveChats(conversations, question, limit);
  return picked.map((hit) => {
    const conversation = conversations.find((item) => item.id === hit.id);
    if (!conversation) return '';
    const lines = [`<conversation id="${conversation.id}" title="${conversation.title}">`];
    for (const message of conversation.messages) {
      if (message.role !== 'user' && message.role !== 'assistant') continue;
      lines.push(`${message.role.toUpperCase()}: ${message.text.slice(0, 400)}`);
    }
    lines.push('</conversation>');
    return lines.join('\n');
  }).filter(Boolean).join('\n\n');
}

const DB_NAME = 'chat-insights';
const DB_VERSION = 2;

function openEmbeddingDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of ['meta', 'keys', 'checkpoints', 'embeddings']) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB failed'));
  });
}

export function idbEmbeddingStore(): EmbeddingStore {
  return {
    async get(fingerprint) {
      const db = await openEmbeddingDb();
      return new Promise((resolve, reject) => {
        const request = db.transaction('embeddings', 'readonly').objectStore('embeddings').get(fingerprint);
        request.onsuccess = () => resolve((request.result as EmbeddingRecord | undefined) ?? null);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
      });
    },
    async put(record) {
      const db = await openEmbeddingDb();
      await new Promise<void>((resolve, reject) => {
        const request = db.transaction('embeddings', 'readwrite').objectStore('embeddings').put(record, record.fingerprint);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
      });
    },
  };
}

export function memoryEmbeddingStore(): EmbeddingStore {
  const map = new Map<string, EmbeddingRecord>();
  return {
    get: async (fingerprint) => map.get(fingerprint) ?? null,
    put: async (record) => { map.set(record.fingerprint, record); },
  };
}
