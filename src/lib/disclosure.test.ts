import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTENT_SECURITY_POLICY } from './insights/csp';
import { ACCOUNT_KEY_HELP, CONSENT_POINTS, LOCAL_READ_NOTICE } from './insights/copy';

const files = [
  'src/pages/HomePage.tsx',
  'src/pages/ReadPage.tsx',
  'src/pages/PrivacyPage.tsx',
  'src/pages/TermsPage.tsx',
  'src/pages/DashboardPage.tsx',
  'src/components/insights/SetupPanel.tsx',
  'src/lib/insights/copy.ts',
  'src/lib/insights/hydratePremium.ts',
  'README.md',
];

describe('storage disclosure', () => {
  it('says raw exports stay in the browser and account keys stay optional', () => {
    expect(LOCAL_READ_NOTICE).toMatch(/never uploaded to our servers/);
    expect(LOCAL_READ_NOTICE).toMatch(/No account is required/);
    expect(ACCOUNT_KEY_HELP).toMatch(/stored encrypted on the server and tied to your account/);
    expect(ACCOUNT_KEY_HELP).toMatch(/does not delete/);
    expect(CONSENT_POINTS.join('\n')).toMatch(/only if I am signed in and I check Save key to my account/);
    expect(CONTENT_SECURITY_POLICY).toContain('https://*.supabase.co');
  });

  it('does not claim a new raw export is stored for security review', () => {
    const combined = files.map((file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')).join('\n');
    expect(combined).toContain('bhanson8@asu.edu');
    expect(combined).toContain('personal hobby project');
    expect(combined).toContain('Parsing and the analysis run in your browser');
    expect(combined).toContain('never uploaded to our servers');
    expect(combined).not.toContain('stored on our servers for security review');
    expect(combined).not.toContain('archiveExportFile');
    expect(combined).not.toMatch(/retained for \d+ (days|months|years)/i);
    expect(combined).not.toMatch(/deleted after \d+/i);
  });
});
