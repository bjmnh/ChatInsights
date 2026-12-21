import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import MonthlyRecap from '../components/insights/MonthlyRecap';
import ReceiptDrawer from '../components/insights/ReceiptDrawer';
import { useAuth } from '../contexts/AuthContext';
import ReportView from '../components/insights/ReportView';
import { parseConversationExport } from '../lib/conversationParser';
import type { NormalizedConversation } from '../lib/conversationParser/types';
import { createAdapter, type CompleteRequest, type CompleteResult } from '../lib/insights/adapters';
import { resolveAskKey, unlockAskChoice, type AskKeyChoice, type AskKeyLookup, type ResolvedAskKey } from '../lib/insights/askKey';
import { idbVaultStore, loadCheckpoint } from '../lib/insights/browserStore';
import { caseDownloadName } from '../lib/insights/hydratePremium';
import { listKeys, revealKey } from '../lib/insights/keyVault';
import type { CaseFile } from '../lib/insights/merge';
import { catalogModel, defaultModel, providerPreset } from '../lib/insights/prices';
import { parseExtraAllowlist } from '../lib/insights/proxyPolicy';
import { createDemoAdapter } from '../lib/insights/sample';
import { isExpiredSession, requestSessionExpiry, SESSION_EXPIRED_MESSAGE } from '../lib/authSession';
import { listAccountProviderKeyHints, loadAccountProviderKey, ProviderKeyError } from '../lib/providerKeys/client';
import { supabase } from '../lib/supabase';
import { ATTACH_MISMATCH, attachResult } from '../lib/insights/receipts';
import { exportFingerprint } from '../lib/insights/saveReport';
import { getCaseFile, saveCaseFile } from '../services/caseFileService';

const SavedCasePage: React.FC = () => {
  const { id } = useParams();
  const location = useLocation();
  const recapOnly = location.pathname.endsWith('/recap');
  const [receipt, setReceipt] = useState<{ id: string; quote: string | null } | null>(null);
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState<{ filename: string | null; export_fingerprint: string | null; case_file: CaseFile } | null>(null);
  const [error, setError] = useState('');
  const [conversations, setConversations] = useState<NormalizedConversation[]>([]);
  const [attachError, setAttachError] = useState('');
  const [askComplete, setAskComplete] = useState<((request: CompleteRequest) => Promise<CompleteResult>) | undefined>(undefined);
  const [askKeyNote, setAskKeyNote] = useState('');
  const [askChoices, setAskChoices] = useState<AskKeyChoice[]>([]);
  const [askPrices, setAskPrices] = useState({ input: 0, output: 0 });
  const askLookup = useRef<AskKeyLookup | null>(null);
  const askSecret = useRef('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!id) return;
    getCaseFile(user.id, id)
      .then((row) => {
        if (!row) setError('That report is not on this account.');
        else setFile(row);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not load the report'));
  }, [user, authLoading, id, navigate]);

  useEffect(() => {
    const expected = file?.export_fingerprint;
    if (!expected) return;
    loadCheckpoint().then((checkpoint) => {
      if (checkpoint?.fingerprint === expected && checkpoint.conversations.length) {
        setConversations(checkpoint.conversations);
      }
    }).catch(() => undefined);
  }, [file?.export_fingerprint]);

  const armAsk = (resolved: ResolvedAskKey) => {
    askSecret.current = resolved.secret;
    const preset = providerPreset(resolved.provider);
    const adapter = resolved.provider === 'demo'
      ? createDemoAdapter({ latencyMs: 0 })
      : createAdapter(resolved.provider, {
        apiKey: resolved.secret,
        model: resolved.model,
        baseUrl: preset?.baseUrl,
        extraAllowlist: parseExtraAllowlist(import.meta.env.VITE_PROXY_ALLOWLIST),
      });
    setAskComplete(() => (request: CompleteRequest) => adapter.complete(request));
    const catalog = catalogModel(resolved.provider, resolved.model) ?? defaultModel(resolved.provider);
    setAskPrices({ input: catalog?.input ?? 0, output: catalog?.output ?? 0 });
    if (resolved.provider === 'demo') {
      setAskKeyNote('The demo extractor answers in this browser. No key is sent.');
      return;
    }
    const where = resolved.source === 'account' ? 'saved on your account' : 'remembered on this device';
    setAskKeyNote(`Using the ${preset?.label ?? resolved.provider} key ${where} (••••${resolved.hint}). The key is not stored in the case file or in the question history.`);
    setAskChoices([]);
  };

  useEffect(() => {
    const provider = file?.case_file.model.provider;
    const model = file?.case_file.model.id;
    if (!provider || !model) return;
    let cancelled = false;
    setAskComplete(undefined);
    setAskKeyNote('');
    setAskChoices([]);
    askSecret.current = '';
    if (provider === 'demo') {
      armAsk({ provider: 'demo', model, secret: '', source: 'device', hint: 'demo' });
      return;
    }
    const run = async () => {
      const deviceKeys = await listKeys(idbVaultStore());
      let accountHints: { provider: string; hint: string }[] = [];
      let accessToken: string | null = null;
      if (user) {
        const { data } = await supabase.auth.getSession();
        accessToken = data.session?.access_token ?? null;
        if (accessToken) {
          try {
            accountHints = await listAccountProviderKeyHints({
              supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
              anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
              accessToken,
            });
          } catch (error) {
            if (error instanceof ProviderKeyError && isExpiredSession({ status: error.status, message: error.message })) {
              requestSessionExpiry();
              setAskKeyNote(SESSION_EXPIRED_MESSAGE);
            }
          }
        }
      }
      const lookup: AskKeyLookup = {
        preferredProvider: provider,
        preferredModel: model,
        accountHints,
        deviceKeys,
        loadAccountSecret: async (nextProvider) => {
          if (!accessToken) return null;
          try {
            return await loadAccountProviderKey({
              supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
              anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
              accessToken,
              provider: nextProvider,
            });
          } catch (error) {
            if (error instanceof ProviderKeyError && isExpiredSession({ status: error.status, message: error.message })) {
              requestSessionExpiry();
              setAskKeyNote(SESSION_EXPIRED_MESSAGE);
            }
            return null;
          }
        },
        revealDeviceSecret: (id) => revealKey(idbVaultStore(), id),
      };
      askLookup.current = lookup;
      const resolved = await resolveAskKey(lookup);
      if (cancelled) return;
      if (resolved.key) armAsk(resolved.key);
      else setAskChoices(resolved.choices);
    };
    run().catch(() => undefined);
    return () => {
      cancelled = true;
      askSecret.current = '';
    };
  }, [file?.case_file.model.provider, file?.case_file.model.id, user]);

  const attachExport = async (upload: File) => {
    setAttachError('');
    try {
      const bytes = new Uint8Array(await upload.arrayBuffer());
      const parsed = await parseConversationExport(upload.name, bytes);
      const actual = await exportFingerprint(parsed.conversations);
      if (attachResult(actual, file?.export_fingerprint) !== 'match') {
        setAttachError(ATTACH_MISMATCH);
        return;
      }
      setConversations(parsed.conversations);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : ATTACH_MISMATCH);
    }
  };

  if (authLoading || (!file && !error)) return <p className="mx-auto max-w-3xl px-4 py-12 text-sm text-muted-foreground">Loading…</p>;
  if (error) return <p className="mx-auto max-w-3xl px-4 py-12 text-sm text-muted-foreground">{error}</p>;
  if (!file) return <p className="mx-auto max-w-3xl px-4 py-12 text-sm text-muted-foreground">Loading…</p>;

  const download = () => {
    const blob = new Blob([JSON.stringify(file.case_file, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = caseDownloadName(file.filename);
    link.click();
    URL.revokeObjectURL(url);
  };

  if (recapOnly) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10" data-testid="recap-page">
        <button type="button" className="text-sm text-primary underline" onClick={() => navigate(`/saved/${id}`)}>Back to the case file</button>
        <MonthlyRecap caseFile={file.case_file} conversations={conversations} onOpen={(conversationId, quote) => setReceipt({ id: conversationId, quote })} />
        <ReceiptDrawer
          conversationId={receipt?.id ?? null}
          quote={receipt?.quote ?? null}
          conversations={conversations}
          onClose={() => setReceipt(null)}
          onAttach={(upload) => { attachExport(upload).catch(() => undefined); }}
          attachError={attachError}
        />
      </div>
    );
  }

  return (
    <ReportView
      caseFile={file.case_file}
      conversations={conversations}
      onDownload={download}
      onClose={() => navigate('/dashboard')}
      onAttachExport={(upload) => { attachExport(upload).catch(() => undefined); }}
      attachError={attachError}
      ask={{
        prices: askPrices.input || askPrices.output ? askPrices : {
          input: catalogModel(file.case_file.model.provider, file.case_file.model.id)?.input ?? 0,
          output: catalogModel(file.case_file.model.provider, file.case_file.model.id)?.output ?? 0,
        },
        complete: askComplete,
        keyNote: askKeyNote || undefined,
        keyChoices: askChoices,
        onPickKey: (choice) => {
          const lookup = askLookup.current;
          if (!lookup) return;
          unlockAskChoice(choice, lookup).then((resolved) => {
            if (resolved) armAsk(resolved);
          }).catch(() => undefined);
        },
      }}
      onCaseFile={(next) => {
        setFile({ ...file, case_file: next });
        if (user && file.export_fingerprint) {
          saveCaseFile(user.id, file.export_fingerprint, file.filename ?? 'Export', next).catch(() => undefined);
        }
      }}
    />
  );
};

export default SavedCasePage;
