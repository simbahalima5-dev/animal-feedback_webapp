'use client';

import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  LogIn,
  LogOut,
  Plus,
  PawPrint,
  ShieldCheck,
  Sun,
  Moon,
  X,
} from 'lucide-react';

interface NavbarProps {
  searchTerm: string;
  setSearchTerm: (s: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onResetFilters: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenAddAnimal: () => void;
  onShowToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchTerm,
  setSearchTerm,
  theme,
  onToggleTheme,
  onResetFilters,
  onOpenAuth,
  onOpenAddAnimal,
  onShowToast,
}) => {
  const { currentUser, logout } = useAuth();

  const handleLogout = () => {
    logout();
    onShowToast('Signed out safely. See you on the next trail!', 'info');
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        {/* Brand Lockup */}
        <button
          type="button"
          className="brand-lockup"
          onClick={onResetFilters}
          aria-label="Animal Feedback home"
        >
          <div className="brand-mark">
            <PawPrint size={21} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-title">
              Animal <span>Feedback</span>
            </div>
            <div className="brand-subtitle">Wildlife Field Journal</div>
          </div>
        </button>

        {/* Search Field */}
        <div className="header-search">
          <Search size={17} className="header-search-icon" />
          <input
            type="text"
            className="header-search-input"
            placeholder="Search species, scientific name, or habitat..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search animals"
          />
          {searchTerm && (
            <button
              type="button"
              className="header-search-clear"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to Nocturnal Safari (Dark)' : 'Switch to Field Guide (Light)'}
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          {currentUser ? (
            <>
              <button
                type="button"
                onClick={onOpenAddAnimal}
                className="btn btn-primary btn-sm"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Add Species</span>
              </button>

              <div className="user-chip">
                <div
                  className="user-avatar"
                  style={{ backgroundColor: currentUser.avatarColor || '#1b4d3e' }}
                >
                  {currentUser.username.charAt(0).toUpperCase()}
                </div>
                <span className="user-name">
                  @{currentUser.username}
                  <ShieldCheck size={14} style={{ color: 'var(--accent-forest)' }} />
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="icon-btn"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="btn btn-ghost btn-sm"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="btn btn-primary btn-sm"
              >
                <LogIn size={15} />
                <span>Join Community</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
