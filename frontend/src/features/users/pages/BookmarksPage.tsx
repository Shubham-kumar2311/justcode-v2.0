import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Bookmark, BookmarkX } from 'lucide-react';

interface BookmarkItem {
  _id: string;
  problemId: {
    _id: string;
    id?: number;
    frontendId?: number;
    title: string;
    difficulty: string;
    frontend_id?: number;
    slug: string;
    topics?: string[];
  };
  createdAt: string;
}

const getDifficultyColor = (diff: string) => {
  switch (diff) {
    case 'Easy': return 'var(--success)';
    case 'Medium': return 'var(--warning)';
    case 'Hard': return 'var(--error)';
    default: return 'var(--text-secondary)';
  }
};

export const BookmarksPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['bookmarks-page'],
    queryFn: async () => {
      const res = await api.get('/bookmarks', { params: { limit: 100 } });
      return res.data;
    },
  });

  const removeMutation = useMutation({
    mutationFn: (problemId: string) => api.post(`/bookmarks/${problemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks-page'] });
      queryClient.invalidateQueries({ queryKey: ['bookmarks-list'] });
    },
  });

  const bookmarks: BookmarkItem[] = data?.data || [];

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 1.5rem', minHeight: 'calc(100vh - 64px - 80px)' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Bookmark size={28} color="var(--accent-primary)" />
          My Bookmarks
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
          Problems you've saved for later
        </p>
      </div>

      {isLoading ? (
        <div className="flex-center" style={{ padding: '4rem' }}>Loading bookmarks...</div>
      ) : isError ? (
        <div className="flex-center" style={{ padding: '4rem', color: 'var(--error)' }}>Failed to load bookmarks.</div>
      ) : bookmarks.length === 0 ? (
        <div className="glass-card flex-center" style={{ padding: '4rem', flexDirection: 'column', gap: '1rem' }}>
          <Bookmark size={48} color="var(--text-muted)" strokeWidth={1.5} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>No bookmarks yet</p>
          <Link to="/problems" className="btn btn-primary">Browse Problems</Link>
        </div>
      ) : (
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>#</th>
                <th style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Title</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Topics</th>
                <th style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Difficulty</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Saved</th>
                <th style={{ padding: '0.75rem 1rem' }}></th>
              </tr>
            </thead>
            <tbody>
              {bookmarks.map((bm) => {
                const p = bm.problemId;
                if (!p) return null;
                return (
                  <tr
                    key={bm._id}
                    style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.2s' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '0.75rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      {p.frontendId ?? p.id ?? p.frontend_id ?? '—'}
                    </td>
                    <td style={{ padding: '0.75rem 1.5rem' }}>
                      <Link to={`/problems/${p._id}`} style={{ fontWeight: 500 }}>
                        {(p.frontendId ?? p.id ?? p.frontend_id) ? `${p.frontendId ?? p.id ?? p.frontend_id}. ` : ''}{p.title}
                      </Link>
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                        {p.topics?.slice(0, 2).map((t) => (
                          <span key={t} style={{
                            fontSize: '0.7rem',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: 'rgba(99, 102, 241, 0.15)',
                            color: 'var(--accent-primary)',
                          }}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem 1.5rem' }}>
                      <span style={{ color: getDifficultyColor(p.difficulty), fontWeight: 500 }}>
                        {p.difficulty}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {new Date(bm.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <button
                        onClick={() => removeMutation.mutate(p._id)}
                        disabled={removeMutation.isPending}
                        title="Remove bookmark"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          padding: '4px',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          transition: 'color 0.2s',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--error)')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                      >
                        <BookmarkX size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '0.75rem 1.5rem', borderTop: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            {bookmarks.length} bookmark{bookmarks.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
};

export default BookmarksPage;
