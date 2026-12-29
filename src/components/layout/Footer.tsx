import React from 'react';
import { Link } from 'react-router-dom';
import DonateLink from '../insights/DonateLink';

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/" className="font-display text-2xl">Chat Insights</Link>
          <p className="mt-2 max-w-sm text-base text-muted-foreground">
            A read of your exported AI chats. You bring the model. You choose how deep to look.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-base text-muted-foreground">
          <Link to="/chatgpt" className="hover:text-foreground">ChatGPT</Link>
          <Link to="/claude" className="hover:text-foreground">Claude</Link>
          <Link to="/gemini" className="hover:text-foreground">Gemini</Link>
          <Link to="/grok" className="hover:text-foreground">Grok</Link>
          <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link to="/terms" className="hover:text-foreground">Terms</Link>
          <Link to="/contact" className="hover:text-foreground">Contact</Link>
          <DonateLink className="hover:text-foreground" />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
