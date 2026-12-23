import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { LogOut, Menu, X } from 'lucide-react';
import DonateLink from '../insights/DonateLink';

const Header: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-[100] border-b border-border bg-paper/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-sm bg-primary text-sm font-bold text-primary-foreground">Ci</span>
          <span className="whitespace-nowrap font-display text-lg tracking-tight sm:text-xl">Chat Insights</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link to="/read" className="hover:text-foreground">Read</Link>
          <a href="/#how" className="hover:text-foreground">How it works</a>
          <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
          <DonateLink className="hover:text-foreground" />
        </nav>

        <button
          type="button"
          className="ml-auto mr-2 rounded-sm border border-border p-2 md:hidden"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-2">
          {loading && !user ? (
            <div className="h-10 w-24" aria-hidden="true" data-testid="header-auth-pending" />
          ) : user ? (
            <>
              <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => navigate('/read')}>
                Read
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-10 w-10 rounded-full p-0">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.user_metadata?.avatar_url} alt="" />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {user.user_metadata?.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-sm font-medium">{user.user_metadata?.name || 'Your account'}</p>
                    {user.email && <p className="text-xs text-muted-foreground">{user.email}</p>}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>Saved reports</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link to="/auth">Sign in</Link>
              </Button>
              <Button onClick={() => navigate('/read')} className="hidden rounded-sm px-4 sm:inline-flex">
                Read an export
              </Button>
            </>
          )}
        </div>
      </div>
      {menuOpen && (
        <nav className="space-y-3 border-t border-border px-4 py-4 text-sm md:hidden" data-testid="mobile-menu">
          <Link to="/read" className="block" onClick={() => setMenuOpen(false)}>Read</Link>
          <a href="/#how" className="block" onClick={() => setMenuOpen(false)}>How it works</a>
          <Link to="/privacy" className="block" onClick={() => setMenuOpen(false)}>Privacy</Link>
          <DonateLink className="block" />
        </nav>
      )}
    </header>
  );
};

export default Header;
