'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  X,
  LogIn,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  PawPrint,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onShowToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onShowToast,
}) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  if (!isOpen) return null;

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setErrorMsg('');
  };

  const handleSwitchMode = (newMode: 'login' | 'register') => {
    setMode(newMode);
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim();

    if (mode === 'login') {
      if (!cleanUsername || !password) {
        setErrorMsg('Please enter both username and password.');
        return;
      }
      setIsSubmitting(true);
      const res = await login(cleanUsername, password);
      setIsSubmitting(false);
      if (res.success) {
        onShowToast(res.message, 'success');
        onClose();
        resetForm();
      } else {
        setErrorMsg(res.message);
      }
    } else {
      if (!cleanUsername || cleanUsername.length < 3) {
        setErrorMsg('Username must be at least 3 characters long.');
        return;
      }
      if (!password || password.length < 4) {
        setErrorMsg('Password must be at least 4 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }

      setIsSubmitting(true);
      const res = await register(cleanUsername, password, confirmPassword);
      setIsSubmitting(false);
      if (res.success) {
        onShowToast(res.message, 'success');
        onClose();
        resetForm();
      } else {
        setErrorMsg(res.message);
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Account authentication">
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ padding: '34px 32px' }}
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            className="brand-mark"
            style={{ margin: '0 auto 14px', width: '48px', height: '48px', borderRadius: '15px' }}
          >
            <PawPrint size={22} />
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '6px' }}>
            {mode === 'login' ? 'Welcome Back' : 'Join the Journal'}
          </h2>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
            {mode === 'login'
              ? 'Sign in to rate species and share wildlife observations.'
              : 'Create your naturalist profile in seconds.'}
          </p>
        </div>

        {/* Segmented Mode Switcher */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
            backgroundColor: 'var(--bg-elevated)',
            padding: '5px',
            borderRadius: 'var(--radius-full)',
            marginBottom: '22px',
          }}
        >
          <button
            type="button"
            onClick={() => handleSwitchMode('login')}
            className={mode === 'login' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
            style={{ width: '100%' }}
          >
            <LogIn size={15} /> Sign In
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('register')}
            className={mode === 'register' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
            style={{ width: '100%' }}
          >
            <UserPlus size={15} /> Register
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              backgroundColor: 'var(--accent-rose-soft)',
              border: '1px solid rgba(201, 59, 82, 0.25)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--accent-rose)',
              fontSize: '0.85rem',
              fontWeight: 500,
              marginBottom: '18px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
            {mode === 'register' && errorMsg.toLowerCase().includes('taken') && (
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              >
                Sign In
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="auth-username">
              Username
            </label>
            <div className="input-wrapper">
              <User className="input-icon" size={17} />
              <input
                id="auth-username"
                type="text"
                className="input-field has-icon"
                placeholder="e.g. WildlifeExplorer"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="auth-password">
              Password
            </label>
            <div className="input-wrapper">
              <Lock className="input-icon" size={17} />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                className="input-field has-icon has-toggle"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
              <button
                type="button"
                className="input-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div className="input-group">
              <label className="input-label" htmlFor="auth-confirm-password">
                Confirm Password
              </label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={17} />
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="input-field has-icon has-toggle"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="input-toggle-btn"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.79rem',
                    fontWeight: 600,
                    marginTop: '4px',
                    color: password === confirmPassword ? 'var(--accent-forest)' : 'var(--accent-rose)',
                  }}
                >
                  {password === confirmPassword ? (
                    <>
                      <CheckCircle2 size={14} /> Passwords match
                    </>
                  ) : (
                    <>
                      <AlertCircle size={14} /> Passwords do not match
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '8px' }}
          >
            {isSubmitting ? (
              <span>Please wait...</span>
            ) : mode === 'login' ? (
              <>
                <LogIn size={17} /> <span>Sign In</span>
              </>
            ) : (
              <>
                <UserPlus size={17} /> <span>Create Account</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
