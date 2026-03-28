import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { api } from '../api';
import { CATEGORIES } from '../utils';

export default function Home() {
  const [stats, setStats] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.getStats().then(setStats);
  }, []);

  if (!stats) return <Layout><div className="text-center py-20 text-sm" style={{ color: 'var(--fg-muted)' }}>Loading...</div></Layout>;

  const tiles = Object.entries(CATEGORIES);

  return (
    <Layout>
      <div className="grid grid-cols-2 mt-4" style={{ gap: '1px', background: 'var(--border)', border: '1px solid var(--border)' }}>
        {tiles.map(([key, cat]) => {
          const count = stats.counts[key] || 0;
          return (
            <button
              key={key}
              onClick={() => navigate(`/category/${key}`)}
              className="p-8 text-left transition-opacity hover:opacity-80 relative"
              style={{ background: 'var(--bg-card)' }}
            >
              <div
                className="absolute top-0 left-0 right-0 h-[2px]"
                style={{ backgroundColor: cat.color }}
              />
              <div className="text-xs uppercase tracking-widest mb-3" style={{ letterSpacing: '0.12em', color: 'var(--fg-muted)' }}>{cat.label}</div>
              <div className={`text-3xl font-light ${count >= 6 ? 'text-[#E24B4A]' : ''}`}>
                {count}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--fg-muted)' }}>
                active project{count !== 1 ? 's' : ''}
              </div>
            </button>
          );
        })}
      </div>
      <div className="text-center mt-8 text-xs tracking-wide uppercase" style={{ color: 'var(--fg-muted)' }}>
        {stats.active} active &middot; {stats.sleeping} sleeping
      </div>
    </Layout>
  );
}
