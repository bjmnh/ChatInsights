import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { landingForPath } from '../lib/insights/exportChecklist';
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-12" data-testid={`landing-${landing.id}`}>
      <p className="text-sm uppercase tracking-[0.18em] text-muted-foreground">Export guide</p>
      <h1 className="mt-3 font-display text-5xl">Read a {landing.name} export</h1>
      <p className="mt-4 text-lg text-muted-foreground">{landing.description}</p>
      <div className="mt-8">
        <Button asChild className="h-12 rounded-full px-6 text-base">
          <Link to="/read">Read an export</Link>
        </Button>
      </div>
      <section className="mt-12">
        <h2 className="font-display text-3xl">How to download it</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-muted-foreground">
          {landing.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p className="mt-4 text-sm">We need: {landing.need}</p>
        <a className="mt-2 inline-block text-sm text-primary underline" href={landing.href} target="_blank" rel="noreferrer">Official export page</a>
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
    </div>
  );
};

export default ProviderLandingPage;
