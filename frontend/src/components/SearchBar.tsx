import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/axios';
import { Search, Hash, Tag, Building2 } from 'lucide-react';

interface AutocompleteItem {
  type: 'problem' | 'topic' | 'company';
  label: string;
  value: string;
  id?: number;
  frontendId?: number;
  frontend_id?: number;
  difficulty?: string;
  problemId?: string;
}

interface SearchBarProps {
  onTopicSelect?: (topic: string) => void;
  placeholder?: string;
  showFullSearch?: boolean;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const difficultyColor = (diff?: string) => {
  switch (diff) {
    case 'Easy': return 'var(--success)';
    case 'Medium': return 'var(--warning)';
    case 'Hard': return 'var(--error)';
    default: return 'var(--text-secondary)';
  }
};

const typeIcon = (type: string) => {
  switch (type) {
    case 'problem': return null;
    case 'topic': return <Tag size={13} style={{ flexShrink: 0 }} />;
    case 'company': return <Building2 size={13} style={{ flexShrink: 0 }} />;
    default: return null;
  }
};

const cleanLabel = (label: string) => {
  return label.replace(/^(\d+\.\s*)+/, '');
};

export const SearchBar: React.FC<SearchBarProps> = ({
  onTopicSelect,
  placeholder = 'Search problems, topics, companies...',
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebounce(query, 250);

  // Fetch autocomplete suggestions
  useEffect(() => {
    if (debouncedQuery.trim().length < 1) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    api.get('/search/autocomplete', { params: { q: debouncedQuery } })
      .then((res) => {
        if (!cancelled) {
          setSuggestions(res.data.suggestions || []);
          setIsOpen(true);
          setActiveIndex(-1);
        }
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => { cancelled = true; };
  }, [debouncedQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item: AutocompleteItem) => {
    setQuery('');
    setIsOpen(false);

    if (item.type === 'problem' && item.problemId) {
      navigate(`/problems/${item.problemId}`);
    } else if (item.type === 'topic' && onTopicSelect) {
      onTopicSelect(item.value);
    } else {
      // Navigate to problems page with search query
      navigate(`/problems?search=${encodeURIComponent(item.value)}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsOpen(false);
    navigate(`/problems?search=${encodeURIComponent(query.trim())}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <form onSubmit={handleSubmit}>
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '0.85rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            id="global-search"
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => suggestions.length > 0 && setIsOpen(true)}
            placeholder={placeholder}
            autoComplete="off"
            style={{
              paddingLeft: '2.25rem',
              paddingRight: '0.75rem',
              width: '100%',
              borderRadius: '8px',
            }}
          />
          {isLoading && (
            <div style={{
              position: 'absolute',
              right: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '14px',
              height: '14px',
              border: '2px solid var(--border-color)',
              borderTop: '2px solid var(--accent-primary)',
              borderRadius: '50%',
              animation: 'spin 0.6s linear infinite',
            }} />
          )}
        </div>
      </form>

      {/* Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          right: 0,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '10px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
          zIndex: 1000,
          overflow: 'hidden',
        }}>
          {suggestions.map((item, idx) => (
            <button
              key={`${item.type}-${item.value}`}
              onMouseDown={(e) => { e.preventDefault(); handleSelect(item); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.65rem 1rem',
                width: '100%',
                background: activeIndex === idx ? 'rgba(99,102,241,0.12)' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-primary)',
                textAlign: 'left',
                transition: 'background 0.15s',
                fontSize: '0.875rem',
                borderBottom: idx < suggestions.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              }}
              onMouseEnter={() => setActiveIndex(idx)}
            >
              {typeIcon(item.type) && <span style={{ color: 'var(--text-muted)' }}>{typeIcon(item.type)}</span>}
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {(item.type === 'problem' && (item.frontendId ?? item.id ?? item.frontend_id)) ? `${item.frontendId ?? item.id ?? item.frontend_id}. ` : ''}{cleanLabel(item.label)}
              </span>
              {item.type === 'problem' && item.difficulty && (
                <span style={{ fontSize: '0.7rem', color: difficultyColor(item.difficulty), flexShrink: 0 }}>
                  {item.difficulty}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
