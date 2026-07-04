import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { CheckCircle2, XCircle, Clock, AlertTriangle, Code2, ChevronLeft, Calendar, Cpu, HardDrive } from 'lucide-react';

interface Submission {
  _id: string;
  problemId: string;
  userId: {
    _id: string;
    username: string;
  } | string;
  code: string;
  language: string;
  status: string;
  verdict?: string;
  runtime?: number;
  memory?: number;
  passedTestcases?: number;
  totalTestcases?: number;
  submittedAt?: string;
  createdAt: string;
  testCaseResults?: {
    index: number;
    input: string;
    expectedOutput: string;
    actualOutput: any;
    passed: boolean;
    error?: string;
    runtimeMs: number;
    memoryKB: number;
  }[];
}

interface SubmissionsTabProps {
  problemId: string;
  contestId?: string;
}

export const SubmissionsTab: React.FC<SubmissionsTabProps> = ({ problemId, contestId }) => {
  const { user } = useAuth();
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['problem-submissions', problemId, contestId],
    queryFn: async () => {
      const endpoint = contestId ? `/contests/${contestId}/submissions` : `/problems/${problemId}/submissions?page=1&limit=30`;
      const res = await api.get(endpoint);
      const subs = (res.data.data || res.data.submissions || []) as Submission[];
      if (contestId) {
        return subs.filter((s: any) => (s.problemId?._id || s.problemId) === problemId);
      }
      return subs;
    },
    enabled: !!user && !!problemId,
  });

  const getStatusBadge = (status: string, verdict?: string) => {
    const displayStatus = (verdict || status || 'UNKNOWN').toUpperCase();
    if (displayStatus === 'ACCEPTED' || displayStatus === 'SOLVED') {
      return (
        <span className="badge badge-success">
          <CheckCircle2 size={14} /> Accepted
        </span>
      );
    }
    if (displayStatus === 'PENDING' || displayStatus === 'RUNNING' || displayStatus === 'JUDGING') {
      return (
        <span className="badge badge-warning">
          <Clock size={14} /> {displayStatus}
        </span>
      );
    }
    return (
      <span className="badge badge-error">
        <XCircle size={14} /> {displayStatus.replace(/_/g, ' ')}
      </span>
    );
  };

  if (!user) {
    return (
      <div className="flex-center animate-fade-in" style={{ padding: '3rem 1rem', flexDirection: 'column', gap: '1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <AlertTriangle size={36} color="var(--warning)" />
        <div>
          <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>Login Required</h4>
          <p style={{ fontSize: '0.9rem' }}>Please log in to view your submission history for this problem.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex-center" style={{ padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
        Loading submission history...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-center" style={{ padding: '3rem 1rem', color: 'var(--error)' }}>
        Failed to load submission history.
      </div>
    );
  }

  const submissions = data || [];

  if (selectedSubmission) {
    return (
      <div className="animate-fade-in" style={{ padding: '1.25rem' }}>
        <button
          onClick={() => setSelectedSubmission(null)}
          className="btn btn-secondary"
          style={{ marginBottom: '1.25rem', padding: '0.5rem 0.85rem', fontSize: '0.85rem' }}
        >
          <ChevronLeft size={16} /> Back to Submissions
        </button>

        <div className="glass-card" style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
          <div className="flex-between" style={{ marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {getStatusBadge(selectedSubmission.status, selectedSubmission.verdict)}
              <span className="badge badge-neutral" style={{ textTransform: 'lowercase' }}>
                {selectedSubmission.language}
              </span>
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Calendar size={14} />
              {new Date(selectedSubmission.submittedAt || selectedSubmission.createdAt).toLocaleString()}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <Cpu size={16} color="var(--accent-primary)" />
              <span>Runtime: </span>
              <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                {selectedSubmission.runtime !== undefined ? `${selectedSubmission.runtime} ms` : 'N/A'}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <HardDrive size={16} color="var(--accent-secondary)" />
              <span>Memory: </span>
              <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                {selectedSubmission.memory !== undefined ? `${(selectedSubmission.memory / 1024).toFixed(2)} MB` : 'N/A'}
              </strong>
            </div>
            {selectedSubmission.totalTestcases !== undefined && selectedSubmission.totalTestcases > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', borderLeft: '1px solid var(--border-color)', paddingLeft: '1.5rem', marginLeft: 'auto' }}>
                <span>Testcases: </span>
                <strong style={{ color: selectedSubmission.passedTestcases === selectedSubmission.totalTestcases ? 'var(--success)' : 'var(--warning)', fontFamily: 'var(--font-mono)' }}>
                  {selectedSubmission.passedTestcases} / {selectedSubmission.totalTestcases}
                </strong>
              </div>
            )}
          </div>
        </div>

        {selectedSubmission.code ? (
          <div>
            <h4 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Code2 size={16} /> Submitted Code
            </h4>
            <pre
              style={{
                background: 'var(--bg-secondary)',
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.5,
              }}
            >
              {selectedSubmission.code}
            </pre>
          </div>
        ) : (
          <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Code content not available for this submission.
          </div>
        )}
      </div>
    );
  }

  if (submissions.length === 0) {
    return (
      <div className="flex-center animate-fade-in" style={{ padding: '4rem 1.5rem', flexDirection: 'column', gap: '1rem', textAlign: 'center' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}>
          <Code2 size={28} color="var(--text-muted)" />
        </div>
        <h4 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.1rem' }}>No Submissions Yet</h4>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '300px', margin: 0, lineHeight: 1.5 }}>
          Run tests or submit your code to see your submission history and performance metrics here.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {submissions.map((sub) => {
          const isAccepted = (sub.verdict || sub.status || '').toUpperCase() === 'ACCEPTED';
          return (
            <div
              key={sub._id}
              className="glass-card"
              style={{
                padding: '1rem 1.25rem',
                cursor: 'pointer',
                borderLeft: `3px solid ${isAccepted ? 'var(--success)' : 'var(--error)'}`,
              }}
              onClick={() => setSelectedSubmission(sub)}
            >
              <div className="flex-between" style={{ marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {getStatusBadge(sub.status, sub.verdict)}
                  <span
                    style={{
                      fontSize: '0.75rem',
                      background: 'var(--bg-secondary)',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '4px',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {sub.language}
                  </span>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {new Date(sub.submittedAt || sub.createdAt).toLocaleDateString()} at{' '}
                  {new Date(sub.submittedAt || sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <div>
                  Runtime: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{sub.runtime !== undefined ? `${sub.runtime} ms` : 'N/A'}</strong>
                </div>
                <div>
                  Memory: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{sub.memory !== undefined ? `${(sub.memory / 1024).toFixed(2)} MB` : 'N/A'}</strong>
                </div>
                {sub.totalTestcases !== undefined && sub.totalTestcases > 0 && (
                  <div>
                    Testcases: <strong style={{ color: sub.passedTestcases === sub.totalTestcases ? 'var(--success)' : 'var(--warning)', fontFamily: 'var(--font-mono)' }}>{sub.passedTestcases}/{sub.totalTestcases}</strong>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
