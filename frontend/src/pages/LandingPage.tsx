import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="animate-fade-in" style={{ background: '#ffffff', minHeight: 'calc(100vh - 64px - 200px)', padding: '5rem 1.5rem 8rem', overflow: 'hidden' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '5rem', alignItems: 'center' }}>
        
        {/* Left Column: Headline & Actions */}
        <div>
          {/* Top Pill Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', padding: '0.4rem 1rem', background: '#f3f4f6', borderRadius: '9999px', border: '1px solid #e5e7eb', marginBottom: '2.5rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#374151', display: 'inline-block' }}></span>
            <span style={{ color: '#4b5563', fontSize: '0.875rem', fontWeight: 500 }}>Weekly Contest 412 starts in 2 days</span>
          </div>

          {/* Main Headline */}
          <h1 style={{ fontSize: 'clamp(2.75rem, 5vw, 4.25rem)', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.1, color: '#111827', marginBottom: '1.5rem', fontFamily: 'var(--font-sans)' }}>
            Master Coding.<br />
            Build Your Future.
          </h1>

          {/* Subtitle */}
          <p style={{ fontSize: '1.125rem', color: '#4b5563', lineHeight: 1.65, marginBottom: '2.5rem', maxWidth: '540px' }}>
            Practice thousands of curated coding problems, compete in live contests, track your progress with detailed analytics, and prepare for technical interviews at the world&apos;s top companies.
          </p>

          {/* Action CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
            <Link 
              to="/problems" 
              style={{ background: '#111827', color: '#ffffff', padding: '0.85rem 1.75rem', borderRadius: '8px', fontWeight: 600, fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' }}
            >
              Start Solving <ArrowRight size={18} />
            </Link>
            <Link 
              to="/contests" 
              style={{ background: '#ffffff', color: '#111827', padding: '0.85rem 1.75rem', borderRadius: '8px', fontWeight: 600, fontSize: '1rem', border: '1px solid #e5e7eb', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}
            >
              Explore Contests
            </Link>
          </div>

          {/* Free note */}
          <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
            Free to start. No credit card required.
          </p>
        </div>

        {/* Right Column: Code Editor Mockup + Floating Badges */}
        <div style={{ position: 'relative', padding: '2rem 1.5rem' }}>
          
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
            <div style={{ padding: '1.5rem', background: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '0.875rem', lineHeight: 1.85, color: '#374151', overflowX: 'auto' }}>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>1</span>
                <span><span style={{ color: '#2563eb', fontWeight: 600 }}>def</span> <span style={{ color: '#059669', fontWeight: 600 }}>two_sum</span>(nums, target):</span>
              </div>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>2</span>
                <span>    seen = &#123;&#125;</span>
              </div>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>3</span>
                <span>    <span style={{ color: '#2563eb', fontWeight: 600 }}>for</span> i, num <span style={{ color: '#2563eb', fontWeight: 600 }}>in</span> <span style={{ color: '#7c3aed' }}>enumerate</span>(nums):</span>
              </div>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>4</span>
                <span>        need = target - num</span>
              </div>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>5</span>
                <span>        <span style={{ color: '#2563eb', fontWeight: 600 }}>if</span> need <span style={{ color: '#2563eb', fontWeight: 600 }}>in</span> seen:</span>
              </div>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>6</span>
                <span>            <span style={{ color: '#2563eb', fontWeight: 600 }}>return</span> [seen[need], i]</span>
              </div>
              <div style={{ display: 'flex' }}>
                <span style={{ color: '#d1d5db', width: '2rem', userSelect: 'none', textAlign: 'right', paddingRight: '1rem', flexShrink: 0 }}>7</span>
                <span>        seen[num] = i</span>
              </div>
            </div>

            {/* Window Footer */}
            <div style={{ background: '#f9fafb', padding: '0.85rem 1.5rem', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6b7280' }}>
                <CheckCircle2 size={16} color="#10b981" />
                <span><strong style={{ color: '#374151' }}>Accepted</strong> · 52 ms · Beats 94.2%</span>
              </div>
              <span style={{ color: '#6b7280', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>Python 3</span>
            </div>
          </div>

          {/* Floating Badge 1: Top Left */}
          <div style={{ position: 'absolute', top: '10%', left: '-15px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#111827' }}>&lt;/&gt;</span>
            <span>10,000+ Problems</span>
          </div>

          {/* Floating Badge 2: Middle Right */}
          <div style={{ position: 'absolute', top: '40%', right: '-20px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>
            <span style={{ color: '#4b5563' }}>&#128264;</span>
            <span>1M+ Submissions</span>
          </div>

          {/* Floating Badge 3: Bottom Left */}
          <div style={{ position: 'absolute', bottom: '25%', left: '-10px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>
            <span>&#127942;</span>
            <span>Weekly Contests</span>
          </div>

          {/* Floating Badge 4: Bottom Right */}
          <div style={{ position: 'absolute', bottom: '-15px', right: '15px', zIndex: 20, background: '#ffffff', border: '1px solid #f3f4f6', padding: '0.65rem 1.15rem', borderRadius: '9999px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#111827' }}>
            <span>&#10024;</span>
            <span>AI Hints</span>
          </div>

        </div>

      </div>
    </div>
  );
};

export default LandingPage;


