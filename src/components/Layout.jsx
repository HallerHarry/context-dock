import React, { useState, useEffect } from 'react';

export default function Layout({ children }) {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <div className="min-h-screen transition-colors" style={{ background: 'var(--bg)', color: 'var(--fg)' }}>
      <header className="flex items-center justify-between px-6 py-5" style={{ borderBottom: '1px solid var(--border)' }}>
        <a href="/" className="text-base font-medium tracking-tight uppercase" style={{ letterSpacing: '0.08em' }}>Context Dock</a>
        <button
          onClick={() => setDark(!dark)}
          className="text-xs px-3 py-1 tracking-wide uppercase transition-colors"
          style={{ letterSpacing: '0.05em', border: '1px solid var(--border)', color: 'var(--fg-muted)' }}
        >
          {dark ? 'Light' : 'Dark'}
        </button>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
