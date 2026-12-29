export const EXPORT_PROVIDERS = ['chatgpt', 'claude', 'gemini', 'grok'] as const;
export type ExportProviderId = (typeof EXPORT_PROVIDERS)[number];

export interface ExportChecklistItem {
  id: ExportProviderId;
  name: string;
  path: string;
  title: string;
  description: string;
  steps: string[];
  need: string;
  wait: string;
  finds: string[];
  href: string;
}

export const EXPORT_CHECKLIST: ExportChecklistItem[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    path: '/chatgpt',
    title: 'ChatGPT export · Chat Insights',
    description: 'How to export ChatGPT history and read it in your browser. Raw chats stay on your device.',
    steps: [
      'Open ChatGPT and go to Settings.',
      'Open Data controls, then Export data.',
      'Confirm the export. OpenAI emails a zip when it is ready.',
      'Download the zip and drop conversations.json, or the zip, on the Read page.',
    ],
    need: 'The .zip from ChatGPT, including conversations.json (or the conversations JSON file from that zip).',
    wait: 'OpenAI’s help page says exports can take up to 7 days to arrive.',
    finds: [
      'People, places, and projects named in the chats you sent.',
      'Decisions, open loops, and worries the model can cite.',
      'Writing style, active months, and exposure counts from the local pass.',
    ],
    href: 'https://help.openai.com/en/articles/7260999-how-do-i-export-my-chatgpt-history-and-data',
  },
  {
    id: 'claude',
    name: 'Claude',
    path: '/claude',
    title: 'Claude export · Chat Insights',
    description: 'How to export Claude chats and read them in your browser. Raw chats stay on your device.',
    steps: [
      'Open claude.ai or Claude Desktop and go to Settings.',
      'Open Privacy, then Export data. If the button moved, use Anthropic’s help page.',
      'Wait for the email with the download link.',
      'Drop the official export archive on the Read page.',
    ],
    need: 'The .zip from the Claude export email, containing conversations.json.',
    wait: 'Usually arrives by email.',
    finds: [
      'People and projects from the conversations in the archive.',
      'Decisions and unfinished threads, with a source chat for each claim.',
      'Local writing stats before any model call.',
    ],
    href: 'https://support.claude.com/en/articles/9450526-export-your-claude-data',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    path: '/gemini',
    title: 'Gemini export · Chat Insights',
    description: 'How to export Gemini Apps from Google Takeout and read the file in your browser.',
    steps: [
      'Open Google Takeout.',
      'Deselect all, then select Gemini Apps.',
      'Create the export and wait for Google’s email.',
      'Drop the Takeout archive on the Read page. Takeout often has prompts only.',
    ],
    need: 'The Google Takeout archive with Gemini Apps selected. The chats are usually JSON or HTML inside that zip.',
    wait: 'Google’s Takeout help says this can take from a few minutes to a few days. Most people get the link the same day.',
    finds: [
      'What you wrote, even when Takeout omits the model replies.',
      'Topics, months, and local style counts from those prompts.',
      'A case file that says when a card was not searched.',
    ],
    href: 'https://takeout.google.com/',
  },
  {
    id: 'grok',
    name: 'Grok',
    path: '/grok',
    title: 'Grok export · Chat Insights',
    description: 'How to download Grok data and read the export in your browser. Raw chats stay on your device.',
    steps: [
      'Open grok.com and go to Settings, then Data Controls.',
      'Use the export or download control. The account page is accounts.x.ai/data.',
      'Download the export file or zip when it is ready.',
      'Drop that file on the Read page. Chats inside X may be in X’s own archive instead.',
    ],
    need: 'The Grok export file or zip from Settings, Data Controls.',
    wait: 'Usually arrives by email.',
    finds: [
      'People, projects, and decisions from Grok conversations.',
      'Open loops and worries with a cited source chat.',
      'Local usage and style counts before you spend on a model.',
    ],
    href: 'https://x.ai/legal/faq',
  },
];

const STORAGE_KEY = 'ci-export-requested';

export interface ExportRequestMark {
  provider: ExportProviderId;
  requestedAt: string;
}

function readAll(storage: Pick<Storage, 'getItem'>): Partial<Record<ExportProviderId, string>> {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) as unknown : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const next: Partial<Record<ExportProviderId, string>> = {};
    for (const id of EXPORT_PROVIDERS) {
      const value = (parsed as Record<string, unknown>)[id];
      if (typeof value === 'string' && value) next[id] = value;
    }
    return next;
  } catch {
    return {};
  }
}

export function exportRequestMark(provider: ExportProviderId, storage: Pick<Storage, 'getItem'> = localStorage): ExportRequestMark | null {
  const requestedAt = readAll(storage)[provider];
  return requestedAt ? { provider, requestedAt } : null;
}

export function setExportRequested(
  provider: ExportProviderId,
  requested: boolean,
  storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
  now = new Date(),
): ExportRequestMark | null {
  const current = readAll(storage);
  if (requested) current[provider] = now.toISOString();
  else delete current[provider];
  storage.setItem(STORAGE_KEY, JSON.stringify(current));
  return requested ? { provider, requestedAt: current[provider]! } : null;
}

export function landingForPath(pathname: string): ExportChecklistItem | undefined {
  return EXPORT_CHECKLIST.find((item) => item.path === pathname);
}
