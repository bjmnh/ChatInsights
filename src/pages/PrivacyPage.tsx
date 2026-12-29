/**
 * DRAFT — owner and counsel review only. Not legal advice.
 * Do not show a draft banner in the UI. Replace every [PLACEHOLDER] before relying on this page.
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { LegalDocument } from '../components/legal/LegalDocument';
import { LEGAL } from '../config/legal';

const SECTIONS = [
  ['who', '1. Who we are'],
  ['collect', '2. What we collect'],
  ['read', '3. How a read works'],
  ['processors', '4. Who processes it'],
  ['storage', '5. Storage and retention'],
  ['security', '6. Security'],
  ['choices', '7. Your choices'],
  ['children', '8. Children'],
  ['transfers', '9. International transfers'],
  ['changes', '10. Changes'],
  ['contact', '11. Contact'],
] as const;

const PrivacyPage: React.FC = () => {
  return (
    <LegalDocument
      title="Privacy Policy"
      lede="How Chat Insights handles a chat export you open in the browser. Raw chats stay on your device and are never uploaded to our servers."
    >
      <section className="rounded-sm border border-border bg-surface p-5" data-testid="privacy-summary">
        <h2 className="!mb-3">Summary</h2>
        <ul>
          <li>Chat Insights is a personal hobby project. Raw chat exports stay in your browser and are never uploaded to our servers.</li>
          <li>A read works without an account. An account is only needed if you choose to save a report.</li>
          <li>Your AI key stays in memory unless you opt in. The key is never stored in report JSON or share cards.</li>
          <li>If a provider blocks the browser, a small relay can send that one batch to the provider and does not store it.</li>
          <li>Questions, including removing a saved report: <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.</li>
        </ul>
      </section>

      <nav className="rounded-sm border border-border p-5" aria-label="Privacy sections" data-testid="privacy-toc">
        <p className="mb-3 font-medium text-foreground">On this page</p>
        <ul className="space-y-1">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <section id="who" className="anchor-target">
        <h2>1. Who we are</h2>
        <p>
          Chat Insights is a personal hobby project, not a business. It is not a company, and it
          does not have a business address. It is not affiliated with, endorsed by, or sponsored by
          the companies that make the chat products you export from.
        </p>
        <p className="mt-3">
          Contact:{' '}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>. See also our{' '}
          <Link to="/contact">Contact</Link> page.
        </p>
      </section>

      <section id="collect" className="anchor-target">
        <h2>2. What we collect</h2>
        <ul>
          <li>
            <strong>Account data, only if you sign in.</strong> Your email address and the
            authentication details handled by Supabase Auth. A read works without an account. If you
            sign in with a provider, we may also receive a name or avatar that provider sends.
          </li>
          <li data-testid="privacy-export">
            <strong>The export you open.</strong> Raw chat exports stay in your browser and are
            never uploaded to our servers. Parsing and the local pass run on this device. No account
            is required. The sample is fake and stays on the page. A chat export can include
            sensitive information about you and about other people. Use only data you have the right
            to use.
          </li>
          <li>
            <strong>Your API key.</strong> It stays in memory for the read unless you opt in. Remember
            on this device stores an encrypted copy in this browser. Save key to my account, shown only when
            you are signed in, stores the key encrypted on the server and ties it to your account. The
            key is never stored in report JSON or share cards. If you do not opt in,
            we do not send the key to our servers for storage.
          </li>
          <li>
            <strong>A saved report, only if you save one.</strong> The finished JSON, which can
            include health, money, and relationship details. The key is not in that JSON. The raw
            export is not stored with it.
          </li>
          <li>
            <strong>Technical data.</strong> Standard server logs kept by our hosting providers, such
            as IP address, browser type, and request time. The relay described below is built
            not to log request bodies or keys.
          </li>
          <li>
            <strong>Sign-in storage in your browser.</strong> We do not run an advertising or
            analytics cookie program. Supabase Auth keeps your session in browser storage so you
            stay signed in. Our hosts may set cookies required to serve the site.
          </li>
        </ul>
      </section>

      <section id="read" className="anchor-target">
        <h2>3. How a read works</h2>
        <p>
          You pick the provider and the model, and you pay that provider. Chat Insights does not
          embed a shared API key and does not buy the tokens. Before a run, the page shows an
          estimate and a short note about that provider’s data use, with a link to their terms.
          That note is a summary, not a guarantee from us.
        </p>
        <p className="mt-3">
          By default the browser calls the provider directly. Emails, phone numbers, and card-like
          numbers are masked first. Names and the rest of the personal detail stay, because that is
          what the report is about. On that path our servers do not see the key or the chat text.
        </p>
        <p className="mt-3">
          If a provider blocks the browser, requests can go through a small relay on our host that
          does not store anything. The relay sends that one batch to a known provider address, then
          forgets it. It does not keep the body or the key, it does not pass along the page address
          your browser came from, and it refuses localhost and private addresses. The progress
          screen says when a batch takes that path. The service is free to use. An optional donation
          link may appear if one is configured. We do not sell your data, and we do not train a
          model of our own on your chats.
        </p>
      </section>

      <section id="processors" className="anchor-target">
        <h2>4. Who processes it</h2>
        <ul>
          <li>
            <strong>Supabase</strong> hosts authentication, encrypted provider keys you choose to
            save to your account, and, if you save a report, the database row for that file.
          </li>
          <li>
            <strong>Netlify</strong> hosts the website and, only when a provider blocks the browser,
            the relay described above.
          </li>
          <li>
            <strong>The provider you choose</strong> receives the packed batch. Their terms apply.
            For Gemini, unpaid quota may be used to improve Google’s products, and paid services are
            described differently in Google’s API terms. Read the note on the setup screen.
          </li>
        </ul>
        <p className="mt-3">
          These providers may process data in the United States and in other countries.
        </p>
      </section>

      <section id="storage" className="anchor-target">
        <h2>5. Storage and retention</h2>
        <p>
          New reads do not upload the raw export. A report you save stays on your account until
          you ask us to delete it. There is no delete button in the app for a saved report, and
          there is no control that closes the whole account. To ask about a saved report, an older
          uploaded export from a previous version of the site, or your account, including a privacy
          or data question, email{' '}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
        </p>
        <p className="mt-3">
          The read itself can leave a checkpoint in this browser so a closed tab can resume.
          Signing out removes that checkpoint, including the report it holds, from this browser.
          An anonymous read can still be there if you create an account right after it. You
          can forget a remembered API key from the setup screen.
        </p>
        <p className="mt-3">
          The service does not charge for a read. If a donation link is shown, it is optional and
          leaves this site. We do not collect card numbers through this app. Backups and logs held
          by our providers may remain for a limited time after something is deleted.
        </p>
      </section>

      <section id="security" className="anchor-target">
        <h2>6. Security</h2>
        <p>
          Data is sent over HTTPS. Saved reports are limited to
          your account by database rules. A key you save to your account is encrypted before it is
          stored, and the encryption secret is not in the browser. A remembered key is also encrypted
          in this browser. That protects against casual inspection of the disk. It does not protect
          against malware, or against a script that runs on this origin. The site sends a strict
          Content-Security-Policy so pages do not load unexpected scripts. No system is perfectly
          secure, and we cannot guarantee absolute security.
        </p>
      </section>

      <section id="choices" className="anchor-target">
        <h2>7. Your choices</h2>
        <p>
          You can read a report without an account, download the report as JSON, and email us to
          request access, correction, or deletion. There is no delete button in the app for a saved
          report. Depending on where you live — for example in the EEA, the UK, or California —
          you may have additional rights. Contact us to use them.
        </p>
      </section>

      <section id="children" className="anchor-target">
        <h2>8. Children</h2>
        <p>
          The read is for adults. Before a run you confirm you are 18 or older. Email{' '}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> if you believe a child
          has given us personal data.
        </p>
      </section>

      <section id="transfers" className="anchor-target">
        <h2>9. International transfers</h2>
        <p>
          If you use the service from outside the country where our providers operate, your
          information may be processed in the United States and in other countries where those
          providers run their systems. Those countries may not offer the same data-protection rules
          as your own.
        </p>
      </section>

      <section id="changes" className="anchor-target">
        <h2>10. Changes</h2>
        <p>
          We will post updates on this page and change the date above. The service is currently free.
          If that changes, the <Link to="/terms">Terms</Link> will say so before a charge exists.
        </p>
      </section>

      <section id="contact" className="anchor-target">
        <h2>11. Contact</h2>
        <p>
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
        </p>
      </section>
    </LegalDocument>
  );
};

export default PrivacyPage;
