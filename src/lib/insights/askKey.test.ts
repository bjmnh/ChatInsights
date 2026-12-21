import { describe, expect, it } from 'vitest';
import { resolveAskKey, unlockAskChoice } from './askKey.ts';

const lookup = (partial: Partial<Parameters<typeof resolveAskKey>[0]> = {}) => ({
  preferredProvider: 'xai',
  preferredModel: 'grok-4.3',
  accountHints: [{ provider: 'xai', hint: 'Cesa' }],
  deviceKeys: [{ id: 'dev-1', provider: 'xai', label: 'xAI ··9999', lastUsed: '2026-01-01', locked: false }],
  loadAccountSecret: async (provider: string) => provider === 'xai' ? { secret: 'account-secret-Cesa', hint: 'Cesa' } : null,
  revealDeviceSecret: async () => 'device-secret-9999',
  ...partial,
});

describe('ask key lookup', () => {
  it('uses the account key for the case file provider before a device key', async () => {
    const resolved = await resolveAskKey(lookup());
    expect(resolved.key).toMatchObject({ provider: 'xai', model: 'grok-4.3', source: 'account', hint: 'Cesa', secret: 'account-secret-Cesa' });
  });

  it('falls back to a device key when the account has none for that provider', async () => {
    const resolved = await resolveAskKey(lookup({
      accountHints: [],
      loadAccountSecret: async () => null,
    }));
    expect(resolved.key).toMatchObject({ source: 'device', secret: 'device-secret-9999', provider: 'xai' });
  });

  it('asks the reader to pick when the case provider has no key and several others exist', async () => {
    const resolved = await resolveAskKey(lookup({
      accountHints: [{ provider: 'openai', hint: '1111' }, { provider: 'anthropic', hint: '2222' }],
      deviceKeys: [],
      loadAccountSecret: async (provider) => ({ secret: `${provider}-secret`, hint: provider === 'openai' ? '1111' : '2222' }),
    }));
    expect(resolved.key).toBeNull();
    expect(resolved.choices.map((choice) => choice.provider)).toEqual(['openai', 'anthropic']);
    const picked = await unlockAskChoice(resolved.choices[1], lookup({
      loadAccountSecret: async (provider) => ({ secret: `${provider}-secret`, hint: '2222' }),
    }));
    expect(picked).toMatchObject({ provider: 'anthropic', source: 'account', secret: 'anthropic-secret' });
    expect(picked?.model).not.toBe('grok-4.3');
  });

  it('does not put the secret into the choice list', async () => {
    const resolved = await resolveAskKey(lookup());
    expect(JSON.stringify(resolved.choices)).not.toContain('account-secret');
    expect(JSON.stringify(resolved.choices)).not.toContain('device-secret');
  });
});
