import React from 'react';
import { Link } from 'react-router-dom';
import DonateLink from '../components/insights/DonateLink';
import { Button } from '../components/ui/button';

const EXPORT_GUIDES = [
  ['/chatgpt', 'ChatGPT'],
  ['/claude', 'Claude'],
  ['/gemini', 'Gemini'],
  ['/grok', 'Grok'],
] as const;

const DEPTH_ROWS = [
  ['Quick scan', 'About the top 10% of chats: the messages you sent, plus a short summary.', 'Writing style, usage, and counts of emails or phone numbers. Several cards say they were not searched.'],
  ['Standard', 'Every chat the first local check flagged. The messages you sent, with the surrounding extract.', 'Unflagged chats are skipped, and the report says so.'],
  ['Deep', 'The messages you sent in every conversation. Assistant replies shortened to a line.', 'Every card is in scope.'],
  ['Full read', 'Full threads, then a second pass that checks quotes.', 'The most expensive option. Still your key, still your provider.'],
] as const;

const HomePage: React.FC = () => {
  return (
    <div data-testid="landing">
      <section className="mx-auto grid max-w-6xl items-end gap-12 px-4 pb-16 pt-12 lg:grid-cols-[1.2fr_0.8fr] lg:pt-20">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-muted-foreground">Private archive · Runs in your browser</p>
          <h1 className="mt-4 font-display text-5xl leading-[0.95] text-balance sm:text-7xl">
            See what your chat history says about you.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Export from ChatGPT, Claude, Gemini, or Grok and get a report on your AI chats where every finding links back to the chat it came from. Parsing runs entirely in your browser, with zero uploads.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild className="h-12 rounded-sm px-6 text-base">
              <Link to="/read">Read an export</Link>
            </Button>
            <Button asChild variant="outline" className="h-12 rounded-sm px-6 text-base">
              <Link to="/read?sample=1">Try the sample</Link>
            </Button>
          </div>
          <p className="mt-4 max-w-xl text-sm text-muted-foreground">
            Local stats and search are free with no key. Optional AI passes use your own key—usually well under $1 on a fast model.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Export guides:{' '}
            {EXPORT_GUIDES.map(([href, label], index) => (
              <React.Fragment key={href}>
                {index > 0 ? ' · ' : null}
                <Link to={href} className="text-foreground underline">{label}</Link>
              </React.Fragment>
            ))}
          </p>
        </div>
        <aside className="rounded-sm border border-border bg-surface p-6 text-ink sm:p-8">
          <p className="text-sm uppercase tracking-[0.18em] text-muted-foreground">Sample excerpt</p>
          <p className="mt-6 font-display text-3xl leading-tight">You mention Dana in 41 conversations, and you call her your sister twice.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {['Conversation 14 · Birthday trip', 'Conversation 31 · Holiday plans'].map((label) => (
              <Link
                key={label}
                to="/read?sample=1"
                className="rounded-sm border border-border bg-inset px-2 py-1 font-mono text-xs tracking-[0.04em] text-foreground underline-offset-2 hover:underline"
              >
                {label}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            Every claim links straight back to the exact chat it came from.
          </p>
        </aside>
      </section>

      <section id="how" className="anchor-target border-y border-border">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-3">
          {[
            ['1. Drop the export', 'The file stays in your browser. Parsing and a first local check show writing stats before any model call.'],
            ['2. Read the free local report', 'Local stats and search run free, with no API key. Bring a key when you want the deeper AI cards. You still see tokens, approximate cost, and time before anything is sent.'],
            ['3. Read the report', 'Every finding cites the exact chats it came from. Share a redacted card, export Markdown or JSON, or save it to an account.'],
          ].map(([title, body]) => (
            <div key={title}>
              <h2 className="font-display text-3xl">{title}</h2>
              <p className="mt-3 text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-4xl sm:text-5xl">How deep should it look?</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          A first local check always runs over every conversation. Depth is how much of that the model is allowed to see.
        </p>
        <div className="mt-8 space-y-4 md:hidden">
          {DEPTH_ROWS.map(([tier, sees, local]) => (
            <article key={tier} className="rounded border border-border p-4">
              <h3 className="font-medium">{tier}</h3>
              <p className="mt-2 text-sm text-muted-foreground"><span className="text-foreground">What the model sees. </span>{sees}</p>
              <p className="mt-2 text-sm text-muted-foreground"><span className="text-foreground">What stays local. </span>{local}</p>
            </article>
          ))}
        </div>
        <div className="mt-8 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-3 pr-4 font-medium">Depth</th>
                <th className="py-3 pr-4 font-medium">What the model sees</th>
                <th className="py-3 font-medium">What stays local</th>
              </tr>
            </thead>
            <tbody>
              {DEPTH_ROWS.map(([tier, sees, local]) => (
                <tr key={tier} className="border-b border-border align-top">
                  <td className="py-4 pr-4 font-medium">{tier}</td>
                  <td className="py-4 pr-4 text-muted-foreground">{sees}</td>
                  <td className="py-4 text-muted-foreground">{local}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="privacy-plain" className="anchor-target border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="font-display text-4xl">Who sees the text</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <p className="text-muted-foreground">Parsing and the analysis run in your browser. Your browser parses the export and holds the key for the read. Raw chat exports stay in your browser and are never uploaded to our servers. On the default path, model calls go to the provider you picked, and that batch is not stored here.</p>
            <p className="text-muted-foreground">If a provider blocks the browser, requests go straight to your AI provider through a small relay that doesn't store anything. The relay only calls known provider addresses. The progress screen says when that happens. Local servers are never sent through the relay.</p>
            <p className="text-muted-foreground">
              Saving is optional. Reports you don't save never leave your browser. A saved account can keep the report. It does not keep the API key unless you opt in, and then the key is encrypted and tied to your account. To remove a saved report, email bhanson8@asu.edu. <Link to="/privacy" className="text-foreground underline">Privacy details</Link>.
            </p>
          </div>
          <p className="mt-8 text-sm text-muted-foreground">
            Export guides: <Link to="/chatgpt" className="text-foreground underline">ChatGPT</Link>
            {' · '}<Link to="/claude" className="text-foreground underline">Claude</Link>
            {' · '}<Link to="/gemini" className="text-foreground underline">Gemini</Link>
            {' · '}<Link to="/grok" className="text-foreground underline">Grok</Link>
          </p>
          <DonateLink className="mt-8 inline-flex text-sm text-primary underline-offset-4 hover:underline" />
        </div>
      </section>
    </div>
  );
};

export default HomePage;
