import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="animate-fade-in" style={{ background: '#ffffff', minHeight: 'calc(100vh - 64px - 200px)', padding: '5rem 1.5rem 8rem', overflow: 'hidden' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '5rem', alignItems: 'center' }}>

        {/* Left Column: Headline & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          
          <h1 style={{ fontSize: 'clamp(3rem, 5vw, 4.25rem)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, color: '#000000', marginBottom: '1.5rem' }}>
            Prepare for technical interviews.
          </h1>

          <p style={{ fontSize: '1.15rem', color: '#4b5563', lineHeight: 1.6, marginBottom: '2.5rem', maxWidth: '480px' }}>
            A curated list of coding questions, live contests, and system design problems to help you land your next job.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link
              to="/problems"
              style={{ background: '#000000', color: '#ffffff', padding: '0.85rem 1.75rem', borderRadius: '6px', fontWeight: 600, fontSize: '1.05rem', textDecoration: 'none' }}
            >
              Start Practicing
            </Link>
            <Link
              to="/contests"
              style={{ background: 'transparent', color: '#000000', padding: '0.85rem 1.75rem', borderRadius: '6px', border: '1px solid #d1d5db', fontWeight: 600, fontSize: '1.05rem', textDecoration: 'none' }}
            >
              Weekly Contests
            </Link>
          </div>
        </div>

      {/* Right Column: Code Editor Mockup + Floating Badges */}
        <div style={{ position: 'relative', padding: '2rem 1.5rem' }}>

          <style>{`
            @keyframes float1 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
            @keyframes float2 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
            @keyframes float3 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }
            
            @keyframes typeLine {
              0% { width: 0; opacity: 0; }
              1% { opacity: 1; }
              100% { width: 100%; opacity: 1; }
            }
            
            .type-code {
              display: inline-block;
              overflow: hidden;
              white-space: pre;
              vertical-align: bottom;
              opacity: 0;
              animation: typeLine 0.6s steps(40, end) forwards;
            }
            .line-1 { animation-delay: 0.5s; }
            .line-2 { animation-delay: 1.1s; }
            .line-3 { animation-delay: 1.5s; }
            .line-4 { animation-delay: 2.1s; }
            .line-5 { animation-delay: 2.6s; }
            .line-6 { animation-delay: 3.2s; }
            .line-7 { animation-delay: 3.8s; }
            
            .code-row { display: flex; align-items: stretch; }
            .line-num { color: #d1d5db; width: 2rem; user-select: none; text-align: right; padding-right: 1rem; flex-shrink: 0; }
          `}</style>

          {/* Main Code Editor Window */}
          <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 1px 1px rgba(0,0,0,0.05)', position: 'relative', zIndex: 10 }}>
            {/* Window Header */}
            <div style={{ background: '#f9fafb', padding: '0.85rem 1.25rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#d1d5db' }}></div>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#d1d5db' }}></div>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#d1d5db' }}></div>
              </div>
              <span style={{ fontSize: '0.85rem', color: '#6b7280', fontFamily: 'var(--font-mono)', fontWeight: 500 }}>two-sum.py</span>
              <span style={{ fontSize: '0.75rem', background: '#e5e7eb', color: '#374151', padding: '0.2rem 0.7rem', borderRadius: '6px', fontWeight: 600 }}>Medium</span>
            </div>

            {/* Problem Description */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f3f4f6', background: '#ffffff' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '0.35rem' }}>1. Two Sum</h3>
              <p style={{ fontSize: '0.9rem', color: '#6b7280', lineHeight: 1.5 }}>
                Given an array of integers, return indices of the two numbers that add up to a target.
              </p>
            </div>

            {/* Code Lines */}
            <div style={{ padding: '1.5rem', background: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '0.875rem', lineHeight: 1.85, color: '#374151', overflowX: 'auto', whiteSpace: 'pre' }}>
              <div className="code-row">
                <span className="line-num">1</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-1"><span style={{ color: '#2563eb', fontWeight: 600 }}>def</span> <span style={{ color: '#059669', fontWeight: 600 }}>two_sum</span>(nums, target):</span></div>
              </div>
              <div className="code-row">
                <span className="line-num">2</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-2">    seen = &#123;&#125;</span></div>
              </div>
              <div className="code-row">
                <span className="line-num">3</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-3">    <span style={{ color: '#2563eb', fontWeight: 600 }}>for</span> i, num <span style={{ color: '#2563eb', fontWeight: 600 }}>in</span> <span style={{ color: '#7c3aed' }}>enumerate</span>(nums):</span></div>
              </div>
              <div className="code-row">
                <span className="line-num">4</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-4">        need = target - num</span></div>
              </div>
              <div className="code-row">
                <span className="line-num">5</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-5">        <span style={{ color: '#2563eb', fontWeight: 600 }}>if</span> need <span style={{ color: '#2563eb', fontWeight: 600 }}>in</span> seen:</span></div>
              </div>
              <div className="code-row">
                <span className="line-num">6</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-6">            <span style={{ color: '#2563eb', fontWeight: 600 }}>return</span> [seen[need], i]</span></div>
              </div>
              <div className="code-row">
                <span className="line-num">7</span>
                <div style={{ flexGrow: 1 }}><span className="type-code line-7">        seen[num] = i</span></div>
              </div>
            </div>

            {/* Window Footer */}
            <div style={{ background: '#f9fafb', padding: '0.85rem 1.5rem', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem', animation: 'typeLine 0.5s ease forwards', animationDelay: '4.5s', opacity: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6b7280' }}>
                <CheckCircle2 size={16} color="#10b981" />
                <span><strong style={{ color: '#374151' }}>Accepted</strong> · 52 ms · Beats 94.2%</span>
              </div>
              <span style={{ color: '#6b7280', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>Python 3</span>
            </div>
          </div>

          {/* Floating Badge 1: Top Left */}
          <div style={{ position: 'absolute', top: '10%', left: '-15px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827', animation: 'float1 4s ease-in-out infinite' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#111827' }}>&lt;/&gt;</span>
            <span>10,000+ Problems</span>
          </div>

          {/* Floating Badge 2: Middle Right */}
          <div style={{ position: 'absolute', top: '40%', right: '-20px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827', animation: 'float2 3.5s ease-in-out infinite 0.5s' }}>
            <span style={{ color: '#4b5563' }}>&#128264;</span>
            <span>1M+ Submissions</span>
          </div>

          {/* Floating Badge 3: Bottom Left */}
          <div style={{ position: 'absolute', bottom: '25%', left: '-10px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827', animation: 'float3 4.5s ease-in-out infinite 1s' }}>
            <span>&#127942;</span>
            <span>Weekly Contests</span>
          </div>

          {/* Floating Badge 4: Bottom Right */}
          <div style={{ position: 'absolute', bottom: '-15px', right: '15px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827', animation: 'float1 3.8s ease-in-out infinite 0.2s' }}>
            <span>&#10024;</span>
            <span>AI Hints</span>
          </div>

        </div>

      </div>
    </div>
  );
};

export default LandingPage;


