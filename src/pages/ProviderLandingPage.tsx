import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { EXPORT_CHECKLIST, landingForPath } from '../lib/insights/exportChecklist';
import { setPageMeta } from '../lib/pageMeta';
import NotFoundPage from './NotFoundPage';

const ProviderLandingPage: React.FC = () => {
  const { pathname } = useLocation();
  const landing = landingForPath(pathname);

  useEffect(() => {
    if (!landing) return;
    setPageMeta(landing.title, landing.description);
    return () => setPageMeta('Chat Insights', 'Read an export of your AI chats. You bring the model and choose how deep to look. The read runs in your browser.');
  }, [landing]);

  if (!landing) return <NotFoundPage />;

  const others = EXPORT_CHECKLIST.filter((item) => item.id !== landing.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12" data-testid={`landing-${landing.id}`}>
      <p className="text-sm uppercase tracking-[0.18em] text-muted-foreground">Export guide</p>
      <h1 className="mt-3 font-display text-5xl">Read a {landing.name} export</h1>
      <p className="mt-4 text-lg text-muted-foreground">{landing.description}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild className="h-12 rounded-sm px-6 text-base">
          <Link to="/read">Read an export</Link>
        </Button>
        <Button asChild variant="outline" className="h-12 rounded-sm border-border bg-surface px-6 text-base">
          <a href={landing.href} target="_blank" rel="noreferrer">Open {landing.name} export page ↗</a>
        </Button>
      </div>
      <section className="mt-12">
        <h2 className="font-display text-3xl">How to download it</h2>
        <ol className="mt-4 space-y-3 rounded-sm border border-border bg-surface p-5">
          {landing.steps.map((step, index) => (
            <li key={step} className="flex gap-4">
              <span className="font-mono text-sm text-primary">{String(index + 1).padStart(2, '0')}</span>
              <span className="text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm">We need: {landing.need}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="h-12 rounded-sm px-6 text-base">
            <Link to="/read">Read an export</Link>
          </Button>
          <Button asChild variant="outline" className="h-12 rounded-sm border-border bg-surface px-6 text-base">
            <a href={landing.href} target="_blank" rel="noreferrer">Open {landing.name} export page ↗</a>
          </Button>
        </div>
      </section>
      <section className="mt-12">
        <h2 className="font-display text-3xl">What Chat Insights finds</h2>
        <ul className="mt-4 space-y-2 text-muted-foreground">
          {landing.finds.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
      <p className="mt-10 text-sm text-muted-foreground">
        Raw chat exports stay in your browser. They are never uploaded to our servers. No account is required for a read.
      </p>
      <nav className="mt-8 border-t border-border pt-4 text-sm text-muted-foreground" aria-label="Other export guides">
        Other export guides:{' '}
        {others.map((item, index) => (
          <React.Fragment key={item.id}>
            {index > 0 ? ' · ' : null}
            <Link to={item.path} className="text-foreground underline">{item.name}</Link>
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
};

export default ProviderLandingPage;
