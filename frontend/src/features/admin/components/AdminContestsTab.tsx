import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import {
  Trophy, Plus, Pencil, Trash2, X, Check, Search,
  Users, Code2, BarChart2, Calendar, Clock, AlertCircle,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ContestFormData {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  duration: number;
  scoringType: 'icpc' | 'ioi';
  rules: string;
  allowLateRegistration: boolean;
  freezeDuration: number;
  showLeaderboard: boolean;
  penaltyPerWrongSubmission: number;
  visibility: 'public' | 'private';
  problemIds: string[];
}

const DEFAULT_FORM: ContestFormData = {
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  duration: 120,
  scoringType: 'icpc',
  rules: '',
  allowLateRegistration: true,
  freezeDuration: 0,
  showLeaderboard: true,
  penaltyPerWrongSubmission: 20,
  visibility: 'public',
  problemIds: [],
};

// ─── Status badge ─────────────────────────────────────────────────────────────

const statusColor: Record<string, string> = {
  active: '#10b981',
  upcoming: '#f59e0b',
  ended: '#6b7280',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span style={{
      padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700,
      color: statusColor[status] ?? 'var(--text-muted)',
      background: `${statusColor[status] ?? '#888'}18`,
    }}>
      {status.toUpperCase()}
    </span>
  );
}

// ─── Problem selector ─────────────────────────────────────────────────────────

function ProblemSelector({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState('');

  const { data: problems } = useQuery({
    queryKey: ['admin-problems-list'],
    queryFn: async () => {
      const res = await api.get('/problems', { params: { limit: 500, status: 'all' } });
      return (res.data.data || res.data.problems || []) as any[];
    },
    staleTime: 0,
  });

  const filtered = (problems ?? []).filter((p: any) => {
    const num = (p.frontendId ?? p.frontend_id ?? p.id ?? '').toString();
    const title = (p.title ?? '').toLowerCase();
    return (
      search === '' ||
      title.includes(search.toLowerCase()) ||
      num.includes(search)
    );
  });

  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else onChange([...selected, id]);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.4rem 0.75rem', marginBottom: '0.75rem' }}>
        <Search size={15} color="var(--text-muted)" />
        <input
          type="text"
          placeholder="Search problems..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.88rem', flex: 1 }}
        />
      </div>
      <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        {filtered.slice(0, 50).map((p: any) => {
          const isSelected = selected.includes(p._id);
          const num = p.frontendId ?? p.frontend_id ?? p.id;
          return (
            <div
              key={p._id}
              onClick={() => toggle(p._id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem',
                padding: '0.5rem 0.75rem', borderRadius: '7px', cursor: 'pointer',
                background: isSelected ? 'rgba(99,102,241,0.12)' : 'transparent',
                border: `1px solid ${isSelected ? 'rgba(99,102,241,0.3)' : 'var(--border-color)'}`,
                transition: 'all 0.15s',
              }}
            >
              <div style={{
                width: 18, height: 18, borderRadius: '4px',
                border: `2px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                background: isSelected ? 'var(--accent-primary)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                {isSelected && <Check size={11} color="white" />}
              </div>
              <span style={{ fontSize: '0.88rem', flex: 1 }}>{num ? `${num}. ` : ''}{p.title}</span>
              <span style={{ fontSize: '0.75rem', color: p.difficulty === 'Easy' ? '#10b981' : p.difficulty === 'Medium' ? '#f59e0b' : '#ef4444', fontWeight: 700 }}>{p.difficulty}</span>
            </div>
          );
        })}
      </div>
      {selected.length > 0 && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--accent-primary)' }}>
          {selected.length} problem(s) selected
        </div>
      )}
    </div>
  );
}

// ─── ContestFormModal ─────────────────────────────────────────────────────────

function ContestFormModal({
  initial,
  onClose,
  onSave,
  isPending,
  error,
}: {
  initial: ContestFormData & { _id?: string };
  onClose: () => void;
  onSave: (data: ContestFormData & { _id?: string }) => void;
  isPending: boolean;
  error: string | null;
}) {
  const [form, setForm] = useState<ContestFormData & { _id?: string }>(initial);

  const set = (field: keyof ContestFormData, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const validate = (): string | null => {
    if (!form.title.trim()) return 'Title is required.';
    if (!form.description.trim()) return 'Description is required.';
    if (!form.startTime) return 'Start time is required.';
    if (!form.endTime) return 'End time is required.';
    if (new Date(form.startTime) >= new Date(form.endTime)) return 'End time must be after start time.';
    if (form.duration <= 0) return 'Duration must be > 0.';
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) { alert(err); return; }
    onSave(form);
  };

  const fieldStyle: React.CSSProperties = {
    padding: '0.55rem 0.75rem',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    width: '100%',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: '0.82rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    marginBottom: '0.35rem',
    display: 'block',
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      padding: '1rem',
    }}>
      <div style={{
        background: 'var(--bg-primary)', borderRadius: '16px',
        width: '100%', maxWidth: '680px', maxHeight: '90vh',
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
        border: '1px solid var(--border-color)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <h3 style={{ margin: 0, fontWeight: 700 }}>{form._id ? 'Edit Contest' : 'Create Contest'}</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1 }}>
          <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {error && (
              <div style={{ padding: '0.75rem', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <div>
              <label style={labelStyle}>Title *</label>
              <input style={fieldStyle} value={form.title} onChange={(e) => set('title', e.target.value)} required />
            </div>

            <div>
              <label style={labelStyle}>Description *</label>
              <textarea style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical' }} value={form.description} onChange={(e) => set('description', e.target.value)} required />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Start Time *</label>
                <input type="datetime-local" style={fieldStyle} value={form.startTime} onChange={(e) => set('startTime', e.target.value)} required />
              </div>
              <div>
                <label style={labelStyle}>End Time *</label>
                <input type="datetime-local" style={fieldStyle} value={form.endTime} onChange={(e) => set('endTime', e.target.value)} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Duration (minutes) *</label>
                <input type="number" style={fieldStyle} value={form.duration} min={1} onChange={(e) => set('duration', Number(e.target.value))} required />
              </div>
              <div>
                <label style={labelStyle}>Scoring Type</label>
                <select style={fieldStyle} value={form.scoringType} onChange={(e) => set('scoringType', e.target.value as any)}>
                  <option value="icpc">ICPC</option>
                  <option value="ioi">IOI</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={labelStyle}>Penalty per WA (min)</label>
                <input type="number" style={fieldStyle} value={form.penaltyPerWrongSubmission} min={0} onChange={(e) => set('penaltyPerWrongSubmission', Number(e.target.value))} />
              </div>
              <div>
                <label style={labelStyle}>Leaderboard Freeze (min before end)</label>
                <input type="number" style={fieldStyle} value={form.freezeDuration} min={0} onChange={(e) => set('freezeDuration', Number(e.target.value))} />
              </div>
            </div>

            {/* Toggles */}
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              {[
                { label: 'Allow Late Registration', field: 'allowLateRegistration' as const },
                { label: 'Show Leaderboard', field: 'showLeaderboard' as const },
              ].map(({ label, field }) => (
                <label key={field} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input type="checkbox" checked={form[field] as boolean} onChange={(e) => set(field, e.target.checked)} />
                  {label}
                </label>
              ))}
              <div>
                <select style={{ ...fieldStyle, width: 'auto' }} value={form.visibility} onChange={(e) => set('visibility', e.target.value as any)}>
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Rules (optional)</label>
              <textarea style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical' }} value={form.rules} onChange={(e) => set('rules', e.target.value)} placeholder="Enter contest rules..." />
            </div>

            {/* Problem selector */}
            <div>
              <label style={labelStyle}><Code2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '0.35rem' }} />Problems</label>
              <ProblemSelector
                selected={form.problemIds}
                onChange={(ids) => set('problemIds', ids)}
              />
            </div>
          </div>

          {/* Footer */}
          <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isPending}>
              {isPending ? 'Saving…' : form._id ? 'Save Changes' : 'Create Contest'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Analytics Panel ──────────────────────────────────────────────────────────

function AnalyticsPanel({ contestId, onClose }: { contestId: string; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['contest-analytics', contestId],
    queryFn: async () => {
      const res = await api.get(`/contests/${contestId}/analytics`);
      return res.data.data;
    },
  });

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: 'var(--bg-primary)', borderRadius: '16px', width: '500px', padding: '2rem', border: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><BarChart2 size={20} color="var(--accent-primary)" /> Analytics</h3>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
        </div>

        {isLoading ? (
          <div className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading analytics...</div>
        ) : data ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {[
              { label: 'Participants', value: data.participantCount, icon: <Users size={18} /> },
              { label: 'Total Submissions', value: data.totalSubmissions, icon: <Code2 size={18} /> },
              { label: 'Accepted', value: data.acceptedSubmissions, icon: <Check size={18} /> },
              { label: 'Acceptance Rate', value: `${data.acceptanceRate}%`, icon: <BarChart2 size={18} /> },
              { label: 'Avg Attempts', value: data.avgAttempts, icon: <Clock size={18} /> },
              { label: 'Avg Solve Time', value: `${data.avgSolveTimeMinutes} min`, icon: <Calendar size={18} /> },
            ].map(({ label, value, icon }) => (
              <div key={label} style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                  {icon} {label}
                </div>
                <div style={{ fontWeight: 700, fontSize: '1.4rem' }}>{value}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── AdminContestsTab ─────────────────────────────────────────────────────────

export const AdminContestsTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [modalContest, setModalContest] = useState<(ContestFormData & { _id?: string }) | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [analyticsId, setAnalyticsId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const { data: contests, isLoading } = useQuery({
    queryKey: ['admin-contests'],
    queryFn: async () => {
      const res = await api.get('/contests');
      return res.data.data as any[];
    },
  });

  // ── ISO local datetime string for <input type="datetime-local"> ──────────
  const toLocalISO = (d: string | Date) => {
    const date = new Date(d);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };

  // ── Create / Update ──────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: async (data: ContestFormData & { _id?: string }) => {
      const payload = {
        ...data,
        startTime: new Date(data.startTime).toISOString(),
        endTime: new Date(data.endTime).toISOString(),
      };
      if (data._id) {
        const { _id, ...body } = payload;
        return api.put(`/contests/${_id}`, body);
      }
      return api.post('/contests', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-contests'] });
      queryClient.invalidateQueries({ queryKey: ['contests'] });
      setModalContest(null);
      setMutationError(null);
    },
    onError: (err: any) => {
      setMutationError(err.response?.data?.message ?? 'Failed to save contest.');
    },
  });

  // ── Delete ───────────────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/contests/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-contests'] });
      queryClient.invalidateQueries({ queryKey: ['contests'] });
      setDeleteId(null);
    },
  });

  const openCreate = () => {
    setMutationError(null);
    setModalContest({ ...DEFAULT_FORM });
  };

  const openEdit = (contest: any) => {
    setMutationError(null);
    setModalContest({
      _id: contest._id,
      title: contest.title,
      description: contest.description,
      startTime: toLocalISO(contest.startTime),
      endTime: toLocalISO(contest.endTime),
      duration: contest.duration,
      scoringType: contest.scoringType ?? 'icpc',
      rules: contest.rules ?? '',
      allowLateRegistration: contest.allowLateRegistration ?? true,
      freezeDuration: contest.freezeDuration ?? 0,
      showLeaderboard: contest.showLeaderboard ?? true,
      penaltyPerWrongSubmission: contest.penaltyPerWrongSubmission ?? 20,
      visibility: contest.visibility ?? 'public',
      problemIds: (contest.problemIds ?? []).map((p: any) => p._id ?? p),
    });
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Trophy size={22} color="var(--accent-primary)" /> Contest Management
        </h2>
        <button className="btn btn-primary" onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={16} /> New Contest
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading contests...</div>
      ) : !contests?.length ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          <Trophy size={40} style={{ opacity: 0.2, marginBottom: '0.75rem' }} />
          <p>No contests yet. Create one to get started.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left' }}>Title</th>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left' }}>Start</th>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'left' }}>End</th>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>Problems</th>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>Participants</th>
                <th style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contests.map((c: any) => (
                <tr key={c._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '0.75rem 0.5rem', fontWeight: 600, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.title}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem' }}><StatusBadge status={c.status} /></td>
                  <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    {new Date(c.startTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    {new Date(c.endTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>{c.problemCount ?? c.problemIds?.length ?? 0}</td>
                  <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>{c.registrationCount ?? 0}</td>
                  <td style={{ padding: '0.75rem 0.5rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                      <button
                        title="Analytics"
                        onClick={() => setAnalyticsId(c._id)}
                        style={{ background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.3rem 0.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}
                      ><BarChart2 size={15} /></button>
                      <button
                        title="Edit"
                        onClick={() => openEdit(c)}
                        style={{ background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.3rem 0.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}
                      ><Pencil size={15} /></button>
                      <button
                        title="Delete"
                        onClick={() => setDeleteId(c._id)}
                        style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', padding: '0.3rem 0.5rem', cursor: 'pointer', color: '#ef4444' }}
                      ><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalContest && (
        <ContestFormModal
          initial={modalContest}
          onClose={() => { setModalContest(null); setMutationError(null); }}
          onSave={(data) => saveMutation.mutate(data)}
          isPending={saveMutation.isPending}
          error={mutationError}
        />
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'var(--bg-primary)', borderRadius: '16px', padding: '2rem', maxWidth: '400px', width: '100%', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginBottom: '1rem' }}>Delete Contest</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Are you sure you want to delete this contest? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                style={{ background: '#ef4444' }}
                onClick={() => deleteMutation.mutate(deleteId!)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {analyticsId && <AnalyticsPanel contestId={analyticsId} onClose={() => setAnalyticsId(null)} />}
    </div>
  );
};
