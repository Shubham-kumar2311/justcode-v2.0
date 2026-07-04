import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import {
  Database, Plus, Pencil, Trash2, X, Check, Search,
  AlertCircle, Code2, Layers, FileText, CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface ProblemFormData {
  _id?: string;
  id?: number;
  frontendId?: number;
  title: string;
  slug?: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: 'published' | 'draft' | 'archived' | 'hidden' | 'contest_only';
  isPremium: boolean;
  description: string;
  topics: string;
  companies: string;
  constraints: string;
}

const DEFAULT_FORM: ProblemFormData = {
  title: '',
  difficulty: 'Medium',
  status: 'published',
  isPremium: false,
  description: '',
  topics: '',
  companies: '',
  constraints: '',
};

function ProblemFormModal({
  initial,
  onClose,
  onSave,
  isPending,
  error,
}: {
  initial: ProblemFormData;
  onClose: () => void;
  onSave: (data: ProblemFormData) => void;
  isPending: boolean;
  error: string | null;
}) {
  const [activeTab, setActiveTab] = useState<'details' | 'testcases'>('details');
  const [form, setForm] = useState<ProblemFormData>(initial);

  // For adding a new testcase
  const [tcInput, setTcInput] = useState('');
  const [tcOutput, setTcOutput] = useState('');
  const [tcExplanation, setTcExplanation] = useState('');
  const [tcIsSample, setTcIsSample] = useState(true);
  const [tcError, setTcError] = useState<string | null>(null);

  const queryClient = useQueryClient();

  // Fetch testcases when in testcases tab
  const { data: testcasesData, isLoading: isLoadingTc } = useQuery({
    queryKey: ['admin-problem-testcases', form._id],
    queryFn: async () => {
      const res = await api.get(`/problems/${form._id}/testcases`);
      return res.data as { sampleTests: any[]; hiddenTests: any[] };
    },
    enabled: Boolean(form._id) && activeTab === 'testcases',
  });

  const addTcMutation = useMutation({
    mutationFn: async () => {
      return api.post(`/problems/${form._id}/testcases`, {
        input: tcInput,
        expectedOutput: tcOutput,
        explanation: tcExplanation,
        isSample: tcIsSample,
      });
    },
    onSuccess: () => {
      setTcInput('');
      setTcOutput('');
      setTcExplanation('');
      setTcError(null);
      queryClient.invalidateQueries({ queryKey: ['admin-problem-testcases', form._id] });
    },
    onError: (err: any) => {
      setTcError(err.response?.data?.message || 'Failed to add testcase.');
    },
  });

  const deleteTcMutation = useMutation({
    mutationFn: async (tcId: string) => {
      return api.delete(`/problems/${form._id}/testcases/${tcId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-problem-testcases', form._id] });
    },
  });

  const set = (field: keyof ProblemFormData, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      alert('Title is required.');
      return;
    }
    if (!form.description.trim()) {
      alert('Description is required.');
      return;
    }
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
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      padding: '1rem', backdropFilter: 'blur(4px)',
    }}>
      <div style={{
        background: 'var(--bg-primary)', borderRadius: '16px',
        width: '100%', maxWidth: '750px', maxHeight: '90vh',
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
        border: '1px solid var(--border-color)', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 36, height: 36, borderRadius: '8px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Code2 size={20} color="var(--accent-primary)" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontWeight: 700 }}>{form._id ? 'Edit Problem' : 'Create Problem'}</h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{form._id ? `ID: ${form.frontendId ?? form.id} • ${form.title}` : 'Add a new coding challenge to the platform'}</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Modal Tabs if editing */}
        {form._id && (
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              style={{
                flex: 1, padding: '0.75rem', background: 'transparent', border: 'none',
                borderBottom: activeTab === 'details' ? '2px solid var(--accent-primary)' : '2px solid transparent',
                color: activeTab === 'details' ? 'var(--text-primary)' : 'var(--text-muted)',
                fontWeight: activeTab === 'details' ? 700 : 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
            >
              <FileText size={16} /> Problem Details
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('testcases')}
              style={{
                flex: 1, padding: '0.75rem', background: 'transparent', border: 'none',
                borderBottom: activeTab === 'testcases' ? '2px solid var(--accent-primary)' : '2px solid transparent',
                color: activeTab === 'testcases' ? 'var(--text-primary)' : 'var(--text-muted)',
                fontWeight: activeTab === 'testcases' ? 700 : 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
            >
              <Layers size={16} /> Test Cases
            </button>
          </div>
        )}

        {/* Tab 1: Details */}
        {activeTab === 'details' ? (
          <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1 }}>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {error && (
                <div style={{ padding: '0.75rem', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              {/* ID & Title */}
              <div style={{ display: 'grid', gridTemplateColumns: form._id ? '1fr' : '120px 1fr', gap: '1rem' }}>
                {!form._id && (
                  <div>
                    <label style={labelStyle}>Problem ID *</label>
                    <input type="number" style={fieldStyle} value={form.frontendId ?? ''} onChange={(e) => set('frontendId', Number(e.target.value))} placeholder="e.g. 501" required />
                  </div>
                )}
                <div>
                  <label style={labelStyle}>Title *</label>
                  <input style={fieldStyle} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Two Sum IV - Input is a BST" required />
                </div>
              </div>

              {/* Difficulty & Status */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={labelStyle}>Difficulty</label>
                  <select style={fieldStyle} value={form.difficulty} onChange={(e) => set('difficulty', e.target.value as any)}>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select style={fieldStyle} value={form.status} onChange={(e) => set('status', e.target.value as any)}>
                    <option value="published">Published</option>
                    <option value="contest_only">Contest Only (Hidden)</option>
                    <option value="hidden">Hidden</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={form.isPremium} onChange={(e) => set('isPremium', e.target.checked)} style={{ width: 18, height: 18 }} />
                    Premium Only ⭐
                  </label>
                </div>
              </div>

              {/* Description */}
              <div>
                <label style={labelStyle}>Description (Markdown or Text) *</label>
                <textarea
                  style={{ ...fieldStyle, minHeight: '160px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem' }}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="Describe the problem statement, input formats, and requirements..."
                  required
                />
              </div>

              {/* Topics & Companies */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={labelStyle}>Topics (comma-separated)</label>
                  <input style={fieldStyle} value={form.topics} onChange={(e) => set('topics', e.target.value)} placeholder="e.g. Array, Hash Table, Two Pointers" />
                </div>
                <div>
                  <label style={labelStyle}>Companies (comma-separated)</label>
                  <input style={fieldStyle} value={form.companies} onChange={(e) => set('companies', e.target.value)} placeholder="e.g. Google, Amazon, Meta" />
                </div>
              </div>

              {/* Constraints */}
              <div>
                <label style={labelStyle}>Constraints (one per line)</label>
                <textarea
                  style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem' }}
                  value={form.constraints}
                  onChange={(e) => set('constraints', e.target.value)}
                  placeholder="2 <= nums.length <= 10^4&#10;-10^9 <= nums[i] <= 10^9&#10;-10^9 <= target <= 10^9"
                />
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', background: 'var(--bg-secondary)' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={isPending} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={16} />
                {isPending ? 'Saving…' : form._id ? 'Update Problem' : 'Create Problem'}
              </button>
            </div>
          </form>
        ) : (
          /* Tab 2: Test Cases */
          <div style={{ overflowY: 'auto', flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Existing Test Cases List */}
            <div>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', color: 'var(--text-primary)' }}>Existing Test Cases</h4>
              {isLoadingTc ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading test cases...</div>
              ) : !testcasesData || (testcasesData.sampleTests.length === 0 && testcasesData.hiddenTests.length === 0) ? (
                <div style={{ padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No test cases found. Add one below!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {testcasesData.sampleTests.map((tc: any, idx: number) => (
                    <div key={tc._id || idx} style={{ padding: '0.8rem 1rem', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1, fontSize: '0.85rem', fontFamily: 'monospace' }}>
                        <div style={{ fontWeight: 700, color: '#10b981', marginBottom: '0.25rem' }}>Sample #{idx + 1}</div>
                        <div><strong>Input:</strong> {typeof tc.input === 'object' ? JSON.stringify(tc.input) : String(tc.input)}</div>
                        <div><strong>Output:</strong> {typeof tc.output === 'object' ? JSON.stringify(tc.output) : String(tc.output)}</div>
                        {tc.explanation && <div style={{ color: 'var(--text-muted)', marginTop: '0.25rem', fontFamily: 'sans-serif' }}>💡 {tc.explanation}</div>}
                      </div>
                      <button onClick={() => deleteTcMutation.mutate(tc._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {testcasesData.hiddenTests.map((tc: any, idx: number) => (
                    <div key={tc._id || idx} style={{ padding: '0.8rem 1rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1, fontSize: '0.85rem', fontFamily: 'monospace' }}>
                        <div style={{ fontWeight: 700, color: 'var(--warning)', marginBottom: '0.25rem' }}>Hidden #{idx + 1}</div>
                        <div><strong>Input:</strong> {typeof tc.input === 'object' ? JSON.stringify(tc.input) : String(tc.input)}</div>
                        <div><strong>Output:</strong> {typeof tc.output === 'object' ? JSON.stringify(tc.output) : String(tc.output)}</div>
                      </div>
                      <button onClick={() => deleteTcMutation.mutate(tc._id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Test Case Form */}
            <div style={{ padding: '1.25rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px' }}>
              <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>Add New Test Case</h4>
              {tcError && (
                <div style={{ padding: '0.5rem', background: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                  {tcError}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={labelStyle}>Input (Raw String or JSON)</label>
                  <textarea style={{ ...fieldStyle, minHeight: '60px', fontFamily: 'monospace' }} value={tcInput} onChange={(e) => setTcInput(e.target.value)} placeholder="e.g. [2,7,11,15]&#10;9" />
                </div>
                <div>
                  <label style={labelStyle}>Expected Output</label>
                  <textarea style={{ ...fieldStyle, minHeight: '60px', fontFamily: 'monospace' }} value={tcOutput} onChange={(e) => setTcOutput(e.target.value)} placeholder="e.g. [0,1]" />
                </div>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Explanation (Optional, shown for sample tests)</label>
                <input style={fieldStyle} value={tcExplanation} onChange={(e) => setTcExplanation(e.target.value)} placeholder="e.g. Because nums[0] + nums[1] == 9, we return [0, 1]." />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                  <input type="checkbox" checked={tcIsSample} onChange={(e) => setTcIsSample(e.target.checked)} style={{ width: 16, height: 16 }} />
                  Sample Test Case (Visible to User)
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => addTcMutation.mutate()}
                  disabled={addTcMutation.isPending || !tcInput.trim() || !tcOutput.trim()}
                  style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}
                >
                  {addTcMutation.isPending ? 'Adding…' : 'Add Test Case'}
                </button>
              </div>
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const AdminProblemsTab: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalProblem, setModalProblem] = useState<ProblemFormData | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-problems', page, search],
    queryFn: async () => {
      const res = await api.get(`/problems?page=${page}&limit=20&search=${search}&status=all`);
      return res.data;
    },
  });

  // Save (Create or Update) Mutation
  const saveMutation = useMutation({
    mutationFn: async (formData: ProblemFormData) => {
      const payload: any = {
        title: formData.title,
        difficulty: formData.difficulty,
        status: formData.status,
        isPremium: formData.isPremium,
        description: formData.description,
        topics: formData.topics ? formData.topics.split(',').map((t) => t.trim()).filter(Boolean) : [],
        companies: formData.companies ? formData.companies.split(',').map((c) => c.trim()).filter(Boolean) : [],
        constraints: formData.constraints ? formData.constraints.split('\n').map((c) => c.trim()).filter(Boolean) : [],
      };

      if (formData._id) {
        return api.put(`/problems/${formData._id}`, payload);
      } else {
        if (formData.frontendId) payload.frontendId = formData.frontendId;
        return api.post('/problems', payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-problems'] });
      queryClient.invalidateQueries({ queryKey: ['problems'] });
      queryClient.invalidateQueries({ queryKey: ['admin-problems-list'] });
      setModalProblem(null);
      setMutationError(null);
    },
    onError: (err: any) => {
      setMutationError(err.response?.data?.message ?? 'Failed to save problem.');
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/problems/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-problems'] });
      queryClient.invalidateQueries({ queryKey: ['problems'] });
      queryClient.invalidateQueries({ queryKey: ['admin-problems-list'] });
      setDeleteId(null);
    },
  });

  const openCreate = () => {
    setMutationError(null);
    setModalProblem({ ...DEFAULT_FORM });
  };

  const openEdit = (problem: any) => {
    setMutationError(null);
    setModalProblem({
      _id: problem._id,
      id: problem.id,
      frontendId: problem.frontendId ?? problem.id,
      title: problem.title || '',
      slug: problem.slug,
      difficulty: problem.difficulty || 'Medium',
      status: problem.status || 'published',
      isPremium: problem.isPremium || false,
      description: problem.description || '',
      topics: (problem.topics || []).join(', '),
      companies: (problem.companies || []).join(', '),
      constraints: (problem.constraints || []).join('\n'),
    });
  };

  if (isLoading) return <div className="flex-center" style={{ padding: '3rem' }}>Loading problems...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Database size={24} color="var(--accent-primary)" />
          <h2 style={{ margin: 0 }}>Problem Management</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search problems..."
              className="input-field"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '250px', paddingLeft: '36px' }}
            />
          </div>
          <button className="btn btn-primary" onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={16} /> New Problem
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.92rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
              <th style={{ padding: '0.8rem 1rem' }}>ID</th>
              <th style={{ padding: '0.8rem 1rem' }}>Title</th>
              <th style={{ padding: '0.8rem 1rem' }}>Difficulty</th>
              <th style={{ padding: '0.8rem 1rem' }}>Status</th>
              <th style={{ padding: '0.8rem 1rem' }}>Topics</th>
              <th style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((problem: any) => (
              <tr key={problem._id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.15s' }}>
                <td style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: 600 }}>{problem.frontendId ?? problem.id ?? problem.frontend_id ?? '—'}</td>
                <td style={{ padding: '1rem', fontWeight: 600 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Link to={`/problems/${problem._id}`} target="_blank" style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>
                      {problem.title}
                    </Link>
                    {problem.isPremium && <span title="Premium Problem" style={{ fontSize: '0.8rem' }}>⭐</span>}
                  </div>
                </td>
                <td style={{ padding: '1rem' }}>
                  <span className="badge" style={{
                    background: problem.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.12)' :
                      problem.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                    color: problem.difficulty === 'Easy' ? '#10b981' :
                      problem.difficulty === 'Medium' ? '#f59e0b' : '#ef4444',
                    fontWeight: 700,
                  }}>
                    {problem.difficulty}
                  </span>
                </td>
                <td style={{ padding: '1rem' }}>
                  <span style={{
                    padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
                    color: problem.status === 'published' ? '#10b981' : problem.status === 'draft' ? '#f59e0b' : '#6b7280',
                    background: problem.status === 'published' ? 'rgba(16, 185, 129, 0.1)' : problem.status === 'draft' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(107, 114, 128, 0.1)',
                  }}>
                    {(problem.status || 'published').toUpperCase()}
                  </span>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.82rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {(problem.topics || []).slice(0, 3).join(', ')}{(problem.topics?.length > 3 ? ` +${problem.topics.length - 3}` : '')}
                </td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                    <button
                      title="Edit Problem & Test Cases"
                      onClick={() => openEdit(problem)}
                      style={{ background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.35rem 0.6rem', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 500 }}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      title="Archive/Delete"
                      onClick={() => setDeleteId(problem._id)}
                      style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', padding: '0.35rem 0.5rem', cursor: 'pointer', color: '#ef4444' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
        <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</button>
        <span className="flex-center">Page {page} of {data?.pagination?.totalPages || 1}</span>
        <button className="btn btn-secondary" disabled={page === (data?.pagination?.totalPages || 1)} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>

      {/* Create / Edit Modal */}
      {modalProblem && (
        <ProblemFormModal
          initial={modalProblem}
          onClose={() => { setModalProblem(null); setMutationError(null); }}
          onSave={(data) => saveMutation.mutate(data)}
          isPending={saveMutation.isPending}
          error={mutationError}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'var(--bg-primary)', borderRadius: '16px', padding: '2rem', maxWidth: '400px', width: '100%', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Archive Problem</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem', lineHeight: 1.5 }}>
              Are you sure you want to archive this problem? Users will no longer see it in active search results.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                style={{ background: '#ef4444' }}
                onClick={() => deleteMutation.mutate(deleteId)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Archiving…' : 'Archive Problem'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
