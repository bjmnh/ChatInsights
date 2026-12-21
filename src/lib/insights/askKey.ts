import type { KeySummary } from './keyVault.ts';
import { defaultModel } from './prices.ts';

export interface AskKeyChoice {
  provider: string;
  source: 'account' | 'device';
  hint: string;
  deviceId?: string;
}

export interface ResolvedAskKey {
  provider: string;
  model: string;
  secret: string;
  source: 'account' | 'device';
  hint: string;
}

export interface AskKeyLookup {
  preferredProvider: string;
  preferredModel: string;
  accountHints: { provider: string; hint: string }[];
  deviceKeys: KeySummary[];
  loadAccountSecret: (provider: string) => Promise<{ secret: string; hint: string } | null>;
  revealDeviceSecret: (id: string) => Promise<string>;
}

function deviceHint(label: string): string {
  const tail = label.replace(/[^a-zA-Z0-9]/g, '').slice(-4);
  return tail || 'key';
}

function modelFor(provider: string, preferredProvider: string, preferredModel: string): string {
  if (provider === preferredProvider && preferredModel) return preferredModel;
  return defaultModel(provider)?.id ?? preferredModel;
}

async function unlock(choice: AskKeyChoice, lookup: AskKeyLookup): Promise<ResolvedAskKey | null> {
  if (choice.source === 'account') {
    const saved = await lookup.loadAccountSecret(choice.provider);
    if (!saved?.secret) return null;
    return {
      provider: choice.provider,
      model: modelFor(choice.provider, lookup.preferredProvider, lookup.preferredModel),
      secret: saved.secret,
      source: 'account',
      hint: saved.hint || choice.hint,
    };
  }
  if (!choice.deviceId) return null;
  const secret = await lookup.revealDeviceSecret(choice.deviceId);
  if (!secret) return null;
  return {
    provider: choice.provider,
    model: modelFor(choice.provider, lookup.preferredProvider, lookup.preferredModel),
    secret,
    source: 'device',
    hint: choice.hint,
  };
}

export function askKeyChoices(lookup: Pick<AskKeyLookup, 'accountHints' | 'deviceKeys'>): AskKeyChoice[] {
  const account = lookup.accountHints.map((item) => ({
    provider: item.provider,
    source: 'account' as const,
    hint: item.hint,
  }));
  const accountProviders = new Set(account.map((item) => item.provider));
  const device = lookup.deviceKeys
    .filter((item) => !item.locked && !accountProviders.has(item.provider))
    .map((item) => ({
      provider: item.provider,
      source: 'device' as const,
      hint: deviceHint(item.label),
      deviceId: item.id,
    }));
  return [...account, ...device];
}

/**
 * Prefer the case file's provider. Account key wins over a device key for that
 * provider. If that provider has no key, use the only other key, or return
 * choices so the reader can pick. Secrets stay in memory.
 */
export async function resolveAskKey(lookup: AskKeyLookup): Promise<{ key: ResolvedAskKey | null; choices: AskKeyChoice[] }> {
  const choices = askKeyChoices(lookup);
  const preferredAccount = choices.find((item) => item.provider === lookup.preferredProvider && item.source === 'account');
  if (preferredAccount) {
    const key = await unlock(preferredAccount, lookup);
    if (key) return { key, choices };
  }
  const preferredDevice = lookup.deviceKeys.find((item) => item.provider === lookup.preferredProvider && !item.locked);
  if (preferredDevice) {
    const key = await unlock({
      provider: preferredDevice.provider,
      source: 'device',
      hint: deviceHint(preferredDevice.label),
      deviceId: preferredDevice.id,
    }, lookup);
    if (key) return { key, choices };
  }
  if (choices.length === 1) {
    const key = await unlock(choices[0], lookup);
    return { key, choices };
  }
  return { key: null, choices };
}

export async function unlockAskChoice(choice: AskKeyChoice, lookup: AskKeyLookup): Promise<ResolvedAskKey | null> {
  return unlock(choice, lookup);
}
