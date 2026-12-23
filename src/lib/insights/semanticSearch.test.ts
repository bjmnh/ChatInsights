import { afterEach, describe, expect, it } from 'vitest';
import type { NormalizedConversation } from '../conversationParser/types.ts';
import {
  chunkConversation,
  chunkText,
  cosineSimilarity,
  enableSemanticSearch,
  hybridRank,
  keywordSearch,
  memoryEmbeddingStore,
  retrieveChatsForAsk,
  searchChats,
  semanticIndexReady,
  setEmbedderFactory,
} from './semanticSearch.ts';

function chat(id: string, title: string, user: string, assistant = 'Noted.'): NormalizedConversation {
  return {
    id,
    title,
    createdAt: '2024-02-11T18:04:00.000Z',
    sourceFormat: 'chatgpt',
    messages: [
      { role: 'user', text: user, timestamp: '2024-02-11T18:04:00.000Z' },
      { role: 'assistant', text: assistant, timestamp: '2024-02-11T18:05:00.000Z' },
    ],
  };
}

afterEach(() => {
  setEmbedderFactory(null);
});

describe('semantic search helpers', () => {
  it('scores identical vectors as 1 and orthogonal vectors as 0', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosineSimilarity([], [1])).toBe(0);
  });

  it('chunks long chats and keeps user and assistant text', () => {
    const long = 'a'.repeat(900);
    expect(chunkText(long).length).toBeGreaterThan(1);
    const chunks = chunkConversation(chat('c1', 'Birthday trip', 'Plan Flagstaff', 'Book the train early.'));
    expect(chunks.some((chunk) => chunk.text.includes('user: Plan Flagstaff'))).toBe(true);
    expect(chunks.some((chunk) => chunk.text.includes('assistant: Book the train early.'))).toBe(true);
  });

  it('ranks a semantic hit above a weaker keyword miss and falls back when the model is off', async () => {
    const conversations = [
      chat('c1', 'Birthday trip', 'My sister turns 30 in May'),
      chat('c2', 'Weather', 'Will it rain tomorrow?'),
    ];
    expect(semanticIndexReady()).toBe(false);
    expect((await searchChats('sister birthday', conversations))[0]?.badge).toBe('Keyword');

    setEmbedderFactory(async () => async (texts) => texts.map((text) => (
      /sister|birthday|may/i.test(text) ? [1, 0] : [0, 1]
    )));
    expect(await enableSemanticSearch(conversations, memoryEmbeddingStore())).toBe(true);
    const hits = await searchChats('family celebration', conversations);
    expect(hits[0]?.id).toBe('c1');
    expect(hits[0]?.badge).toMatch(/Meaning/);
    const excerpt = await retrieveChatsForAsk(conversations, 'family celebration');
    expect(excerpt).toContain('ASSISTANT:');
    expect(excerpt).toContain('id="c1"');
  });

  it('falls back to keyword search when the model loader fails', async () => {
    setEmbedderFactory(async () => {
      throw new Error('offline');
    });
    const conversations = [chat('c1', 'Birthday trip', 'My sister turns 30 in May')];
    expect(await enableSemanticSearch(conversations, memoryEmbeddingStore())).toBe(false);
    expect(semanticIndexReady()).toBe(false);
    expect(keywordSearch('sister', conversations)[0]?.id).toBe('c1');
    expect((await searchChats('sister', conversations))[0]?.id).toBe('c1');
  });

  it('boosts a chunk that also matches the query words', () => {
    const conversations = [chat('c1', 'Rent', 'keep renting'), chat('c2', 'Other', 'hello')];
    const ranked = hybridRank('renting', [1, 0], [
      { fingerprint: 'a', conversationId: 'c1', chunks: [{ text: 'user: keep renting', vector: [0.8, 0.2] }] },
      { fingerprint: 'b', conversationId: 'c2', chunks: [{ text: 'user: hello', vector: [0.9, 0.1] }] },
    ], conversations);
    expect(ranked[0]?.id).toBe('c1');
  });

  it('drops weak meaning matches that do not share query words', () => {
    const conversations = [chat('c1', 'Rent', 'keep renting'), chat('c2', 'Other', 'hello')];
    const ranked = hybridRank('zzzz', [1, 0], [
      { fingerprint: 'b', conversationId: 'c2', chunks: [{ text: 'user: hello', vector: [0.1, 0.9] }] },
    ], conversations);
    expect(ranked).toEqual([]);
  });
});
