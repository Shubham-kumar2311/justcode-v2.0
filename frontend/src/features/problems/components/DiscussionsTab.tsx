import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { MessageSquare, ThumbsUp, ChevronLeft, Plus } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface User {
  _id: string;
  username: string;
  avatar?: string;
}

interface Comment {
  _id: string;
  discussionId: string;
  userId: User;
  content: string;
  upvotes: number;
  upvotedBy: string[];
  createdAt: string;
}

interface Discussion {
  _id: string;
  problemId: string;
  userId: User;
  title: string;
  content: string;
  upvotes: number;
  upvotedBy: string[];
  createdAt: string;
}

export const DiscussionsTab: React.FC<{ problemId: string }> = ({ problemId }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [activeDiscussion, setActiveDiscussion] = useState<Discussion | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newComment, setNewComment] = useState('');

  // Queries
  const { data: discussions, isLoading: loadingDiscussions } = useQuery({
    queryKey: ['discussions', problemId],
    queryFn: async () => {
      const res = await api.get(`/problems/${problemId}/discussions`);
      return res.data.data as Discussion[];
    }
  });

  const { data: comments, isLoading: loadingComments } = useQuery({
    queryKey: ['comments', activeDiscussion?._id],
    queryFn: async () => {
      const res = await api.get(`/discussions/${activeDiscussion?._id}/comments`);
      return res.data.data as Comment[];
    },
    enabled: !!activeDiscussion
  });

  // Mutations
  const createDiscussion = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/problems/${problemId}/discussions`, { title: newTitle, content: newContent });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discussions', problemId] });
      setIsCreating(false);
      setNewTitle('');
      setNewContent('');
    }
  });

  const createComment = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/discussions/${activeDiscussion?._id}/comments`, { content: newComment });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', activeDiscussion?._id] });
      setNewComment('');
    }
  });

  const voteDiscussion = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/discussions/${id}/vote`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discussions', problemId] });
      if (activeDiscussion) {
        queryClient.invalidateQueries({ queryKey: ['discussion', activeDiscussion._id] });
      }
    }
  });

  const voteComment = useMutation({
    mutationFn: async (commentId: string) => {
      const res = await api.post(`/discussions/comments/${commentId}/vote`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', activeDiscussion?._id] });
    }
  });

  if (loadingDiscussions) return <div style={{ padding: '1rem' }}>Loading discussions...</div>;

  // View: Create Discussion
  if (isCreating) {
    return (
      <div style={{ padding: '1rem' }}>
        <button 
          onClick={() => setIsCreating(false)}
          className="btn btn-secondary"
          style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <ChevronLeft size={16} /> Back
        </button>
        <h3 style={{ marginBottom: '1rem' }}>New Discussion</h3>
        <input 
          type="text" 
          placeholder="Title" 
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          className="form-input"
          style={{ marginBottom: '1rem', width: '100%' }}
        />
        <textarea 
          placeholder="Content (Markdown supported)"
          value={newContent}
          onChange={e => setNewContent(e.target.value)}
          className="form-input"
          rows={10}
          style={{ marginBottom: '1rem', width: '100%', resize: 'vertical' }}
        />
        <button 
          className="btn btn-primary" 
          disabled={!newTitle || !newContent || createDiscussion.isPending}
          onClick={() => createDiscussion.mutate()}
        >
          {createDiscussion.isPending ? 'Posting...' : 'Post Discussion'}
        </button>
      </div>
    );
  }

  // View: Discussion Detail
  if (activeDiscussion) {
    // Need to find updated discussion from cache if possible
    const currentDiscussion = discussions?.find(d => d._id === activeDiscussion._id) || activeDiscussion;
    const hasVoted = user && currentDiscussion.upvotedBy?.includes(user._id);

    return (
      <div style={{ padding: '1rem' }}>
        <button 
          onClick={() => setActiveDiscussion(null)}
          className="btn btn-secondary"
          style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <ChevronLeft size={16} /> Back to Discussions
        </button>
        
        <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
            {currentDiscussion.title}
          </h2>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            <span>By {currentDiscussion.userId.username}</span>
            <span>•</span>
            <span>{new Date(currentDiscussion.createdAt).toLocaleDateString()}</span>
          </div>
          <div style={{ color: 'var(--text-primary)', lineHeight: 1.6, marginBottom: '1.5rem' }} className="markdown-body">
            <ReactMarkdown>{currentDiscussion.content}</ReactMarkdown>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              className={`btn ${hasVoted ? 'btn-primary' : 'btn-secondary'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}
              onClick={() => {
                if (!user) return alert('Please login to vote');
                voteDiscussion.mutate(currentDiscussion._id);
              }}
            >
              <ThumbsUp size={16} /> {currentDiscussion.upvotes}
            </button>
          </div>
        </div>

        <h3 style={{ marginBottom: '1rem' }}>Comments</h3>
        
        {user ? (
          <div style={{ marginBottom: '2rem' }}>
            <textarea 
              placeholder="Add a comment..."
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              className="form-input"
              rows={3}
              style={{ width: '100%', marginBottom: '0.5rem' }}
            />
            <button 
              className="btn btn-primary"
              disabled={!newComment.trim() || createComment.isPending}
              onClick={() => createComment.mutate()}
            >
              {createComment.isPending ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        ) : (
          <div style={{ marginBottom: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
            Please login to comment.
          </div>
        )}

        {loadingComments ? (
          <div>Loading comments...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {comments?.map(comment => {
              const commentHasVoted = user && comment.upvotedBy?.includes(user._id);
              return (
                <div key={comment._id} className="glass-card" style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{comment.userId.username}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.95rem' }} className="markdown-body">
                    <ReactMarkdown>{comment.content}</ReactMarkdown>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      className="btn"
                      style={{ 
                        background: 'transparent', 
                        border: 'none', 
                        color: commentHasVoted ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        padding: '0.25rem'
                      }}
                      onClick={() => {
                        if (!user) return alert('Please login to vote');
                        voteComment.mutate(comment._id);
                      }}
                    >
                      <ThumbsUp size={14} /> {comment.upvotes}
                    </button>
                  </div>
                </div>
              );
            })}
            {comments?.length === 0 && <div style={{ color: 'var(--text-secondary)' }}>No comments yet.</div>}
          </div>
        )}
      </div>
    );
  }

  // View: Discussion List
  return (
    <div style={{ padding: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h3 style={{ margin: 0 }}>Discussions</h3>
        <button 
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          onClick={() => {
            if (!user) return alert('Please login to start a discussion');
            setIsCreating(true);
          }}
        >
          <Plus size={16} /> New Discussion
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {discussions?.map(d => (
          <div 
            key={d._id} 
            className="glass-card" 
            style={{ padding: '1.25rem', cursor: 'pointer', transition: 'transform 0.2s' }}
            onClick={() => setActiveDiscussion(d)}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
          >
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{d.title}</h4>
            <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><MessageSquare size={14} /> Discuss</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><ThumbsUp size={14} /> {d.upvotes}</span>
              <span>•</span>
              <span>By {d.userId.username}</span>
            </div>
          </div>
        ))}
        {discussions?.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem 0' }}>
            No discussions yet. Be the first to start one!
          </div>
        )}
      </div>
    </div>
  );
};
