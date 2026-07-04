import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Terminal, Trophy, BookOpen, Cpu, Code2, CheckCircle2, ArrowRight, Play } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="animate-fade-in" style={{ backgroundColor: '#0a0a0b', color: '#f8fafc', minHeight: '100vh', paddingBottom: '4rem' }}>
      {/* Hero Section */}
      <section className="container flex-center" style={{ flexDirection: 'column', textAlign: 'center', padding: '5rem 1.5rem 3rem', minHeight: '75vh' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', padding: '0.4rem 1rem', background: '#18181b', borderRadius: '6px', border: '1px solid #27272a', marginBottom: '2.5rem' }}>
          <span style={{ color: '#f8fafc', fontSize: '0.75rem', fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '0.15rem 0.5rem', background: '#27272a', borderRadius: '4px', letterSpacing: '0.05em' }}>
            ONLINE JUDGE v2.0
          </span>
          <span style={{ color: '#a1a1aa', fontSize: '0.85rem' }}>Competitive Programming & Algorithm Practice</span>
        </div>
        
        <h1 style={{ fontSize: '3.75rem', fontWeight: 700, letterSpacing: '-0.035em', marginBottom: '1.5rem', maxWidth: '850px', lineHeight: 1.15, color: '#f8fafc' }}>
          Master Algorithms. <br />
          <span style={{ color: '#cbd5e1', borderBottom: '2px solid #475569' }}>Write Clean Code. Win Contests.</span>
        </h1>
        
        <p style={{ fontSize: '1.15rem', color: '#94a3b8', marginBottom: '2.5rem', maxWidth: '640px', lineHeight: 1.6 }}>
          A robust online judge built for software engineers and competitive programmers. Practice hundreds of curated problems, evaluate time complexity, and climb the global leaderboard in a distraction-free, reliable environment.
        </p>
        
        <div className="flex-center" style={{ gap: '1rem', flexWrap: 'wrap', marginBottom: '4.5rem' }}>
          <Link 
            to="/problems" 
            className="btn" 
            style={{ padding: '0.85rem 1.75rem', fontSize: '1.05rem', backgroundColor: '#f8fafc', color: '#0f172a', fontWeight: 600, border: '1px solid #ffffff', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }}
          >
            <Terminal size={18} />
            Explore Problemset
          </Link>
          <Link 
            to="/contests" 
            className="btn" 
            style={{ padding: '0.85rem 1.75rem', fontSize: '1.05rem', backgroundColor: '#18181b', color: '#f8fafc', fontWeight: 500, border: '1px solid #3f3f46', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Trophy size={18} />
            View Contests
          </Link>
        </div>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', width: '100%', maxWidth: '960px', padding: '1.75rem 2rem', background: '#121214', border: '1px solid #27272a', borderRadius: '8px', textAlign: 'center' }}>
          <StatBox number="500+" label="Curated Problems" />
          <StatBox number="10+" label="Supported Languages" />
          <StatBox number="< 30ms" label="Sandboxed Execution" />
          <StatBox number="24/7" label="Automated Grading" />
        </div>
      </section>

      {/* Featured Problemset Table */}
      <section className="container" style={{ margin: '4rem auto 6rem', maxWidth: '1000px' }}>
        <div className="flex-between" style={{ marginBottom: '1.5rem', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#71717a', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              // FEATURED ARCHIVE
            </span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f8fafc', marginTop: '0.25rem' }}>Classic Problemset</h2>
          </div>
          <Link to="/problems" style={{ fontSize: '0.9rem', color: '#cbd5e1', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.35rem', textDecoration: 'none' }}>
            View All 500+ Problems <ArrowRight size={16} />
          </Link>
        </div>
        
        <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.2)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.95rem', minWidth: '600px' }}>
              <thead>
                <tr style={{ background: '#18181b', borderBottom: '1px solid #27272a', color: '#71717a', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.85rem 1.25rem', width: '80px' }}>#</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Title</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Category</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Difficulty</th>
                  <th style={{ padding: '0.85rem 1.25rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                <ProblemRow id="101" title="Two Sum" category="Arrays & Hash Table" diff="Easy" diffColor="#10b981" navigate={navigate} />
                <ProblemRow id="146" title="LRU Cache Design" category="Data Structures" diff="Medium" diffColor="#f59e0b" navigate={navigate} />
                <ProblemRow id="207" title="Course Schedule" category="Graph Theory" diff="Medium" diffColor="#f59e0b" navigate={navigate} />
                <ProblemRow id="295" title="Find Median from Data Stream" category="Heap / Priority Queue" diff="Hard" diffColor="#ef4444" navigate={navigate} />
                <ProblemRow id="322" title="Coin Change Minimal" category="Dynamic Programming" diff="Medium" diffColor="#f59e0b" navigate={navigate} />
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Platform Architecture Section */}
      <section style={{ backgroundColor: '#121214', padding: '5rem 0', borderTop: '1px solid #27272a', borderBottom: '1px solid #27272a', width: '100%' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '4rem', maxWidth: '620px', margin: '0 auto 4rem auto' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#71717a', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              // PLATFORM ARCHITECTURE
            </span>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 700, color: '#f8fafc', marginTop: '0.5rem' }}>Engineered for Performance & Rigor</h2>
            <p style={{ color: '#94a3b8', fontSize: '1.05rem', marginTop: '0.75rem' }}>
              Everything you need to master algorithmic thinking and technical interviews without distractions.
            </p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.5rem' }}>
            <ClassicCard 
              icon={<Terminal size={22} color="#f8fafc" />}
              title="Sandboxed Execution"
              description="Powered by Judge0 infrastructure. Your code executes in isolated Docker containers with strict memory, CPU runtime, and security constraints."
            />
            <ClassicCard 
              icon={<Cpu size={22} color="#f8fafc" />}
              title="Multi-Language Judge"
              description="Full support for C++, Java, Python, TypeScript, Rust, and Go. Compile with standard optimization flags (-O2) and precise benchmarking."
            />
            <ClassicCard 
              icon={<Trophy size={22} color="#f8fafc" />}
              title="Contests & ELO Rating"
              description="Participate in timed virtual contests. Track your algorithmic growth with our responsive rating system and global leaderboards."
            />
            <ClassicCard 
              icon={<BookOpen size={22} color="#f8fafc" />}
              title="Structured Learning Paths"
              description="Follow curated playlists designed by experienced engineers to master fundamental data structures and advanced algorithmic paradigms."
            />
            <ClassicCard 
              icon={<Code2 size={22} color="#f8fafc" />}
              title="Advanced Code Editor"
              description="A responsive CodeMirror editor featuring syntax highlighting, vim/emacs keybindings, customizable themes, and instant test evaluation."
            />
            <ClassicCard 
              icon={<CheckCircle2 size={22} color="#f8fafc" />}
              title="Rigorous Test Cases"
              description="Every submission is evaluated against comprehensive edge cases, large inputs, and time-limit checks to ensure algorithmic correctness."
            />
          </div>
        </div>
      </section>

      {/* Terminal Showcase & CTA */}
      <section className="container" style={{ padding: '6rem 1.5rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '780px', margin: '0 auto', background: '#121214', border: '1px solid #27272a', borderRadius: '8px', textAlign: 'left', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)' }}>
          <div style={{ background: '#18181b', padding: '0.75rem 1.25rem', borderBottom: '1px solid #27272a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#3f3f46' }}></div>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#3f3f46' }}></div>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#3f3f46' }}></div>
              <span style={{ marginLeft: '0.75rem', fontSize: '0.8rem', color: '#71717a', fontFamily: 'var(--font-mono)' }}>bash - justcode-judge</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#10b981', fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
              ONLINE
            </span>
          </div>
          <div style={{ padding: '1.75rem', fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.7, overflowX: 'auto' }}>
            <div style={{ color: '#71717a' }}>// Example submission evaluation for Two Sum (C++17)</div>
            <div><span style={{ color: '#f8fafc', fontWeight: 700 }}>$</span> justcode submit --problem=two-sum --lang=cpp</div>
            <div style={{ color: '#94a3b8', marginTop: '0.5rem' }}>Compiling solution.cpp with g++ -O2 -std=c++17...</div>
            <div style={{ color: '#10b981' }}>[✔] Build successful (0.34s)</div>
            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div>[✔] Test Case #1 (Simple Array): <span style={{ color: '#10b981', fontWeight: 600 }}>PASSED</span> <span style={{ color: '#71717a' }}>(1ms, 1.3MB)</span></div>
              <div>[✔] Test Case #2 (Negative Numbers): <span style={{ color: '#10b981', fontWeight: 600 }}>PASSED</span> <span style={{ color: '#71717a' }}>(1ms, 1.3MB)</span></div>
              <div>[✔] Test Case #3 (Large Stress Test): <span style={{ color: '#10b981', fontWeight: 600 }}>PASSED</span> <span style={{ color: '#71717a' }}>(4ms, 1.8MB)</span></div>
            </div>
            <div style={{ marginTop: '1.25rem', padding: '0.85rem 1rem', background: '#18181b', borderLeft: '3px solid #10b981', color: '#f8fafc', fontWeight: 600, fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span>STATUS: ACCEPTED</span>
              <span style={{ color: '#a1a1aa' }}>Runtime: <strong style={{ color: '#f8fafc' }}>2ms</strong> (Beats 96.4%)</span>
              <span style={{ color: '#a1a1aa' }}>Memory: <strong style={{ color: '#f8fafc' }}>1.5MB</strong></span>
            </div>
          </div>
        </div>
        
        <div style={{ marginTop: '4.5rem' }}>
          <h3 style={{ fontSize: '2rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem' }}>Ready to start your practice?</h3>
          <p style={{ color: '#94a3b8', marginBottom: '2rem', fontSize: '1.1rem' }}>Join thousands of developers mastering algorithms and data structures.</p>
          <Link 
            to="/signup" 
            className="btn" 
            style={{ padding: '0.85rem 2.25rem', fontSize: '1.05rem', backgroundColor: '#f8fafc', color: '#0f172a', fontWeight: 600, border: '1px solid #ffffff', borderRadius: '6px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            Create Free Account <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
};

const StatBox = ({ number, label }: { number: string; label: string }) => (
  <div style={{ padding: '0.5rem' }}>
    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f8fafc', fontFamily: 'var(--font-mono)', marginBottom: '0.25rem' }}>
      {number}
    </div>
    <div style={{ fontSize: '0.875rem', color: '#94a3b8', fontWeight: 500 }}>
      {label}
    </div>
  </div>
);

const ProblemRow = ({ id, title, category, diff, diffColor, navigate }: { id: string; title: string; category: string; diff: string; diffColor: string; navigate: (path: string) => void }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <tr 
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ 
        borderBottom: '1px solid #27272a', 
        backgroundColor: hovered ? '#18181b' : 'transparent', 
        transition: 'background-color 0.15s ease',
        cursor: 'pointer' 
      }}
      onClick={() => navigate('/problems')}
    >
      <td style={{ padding: '1rem 1.25rem', fontFamily: 'var(--font-mono)', color: '#71717a', fontSize: '0.85rem' }}>{id}</td>
      <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: '#f8fafc' }}>{title}</td>
      <td style={{ padding: '1rem 1.25rem', color: '#a1a1aa' }}>{category}</td>
      <td style={{ padding: '1rem 1.25rem' }}>
        <span style={{ color: diffColor, fontWeight: 600, fontSize: '0.85rem' }}>{diff}</span>
      </td>
      <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
        <button 
          onClick={(e) => { e.stopPropagation(); navigate('/problems'); }}
          style={{ 
            background: hovered ? '#27272a' : 'transparent', 
            border: '1px solid #3f3f46', 
            color: '#f8fafc', 
            padding: '0.35rem 0.85rem', 
            borderRadius: '4px', 
            fontSize: '0.8rem', 
            fontWeight: 500, 
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}
        >
          <Play size={12} /> Solve
        </button>
      </td>
    </tr>
  );
};

const ClassicCard = ({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div 
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ 
        padding: '2rem', 
        backgroundColor: '#18181b', 
        border: `1px solid ${hovered ? '#52525b' : '#27272a'}`, 
        borderRadius: '8px',
        transition: 'all 0.2s ease',
        transform: hovered ? 'translateY(-2px)' : 'none',
        boxShadow: hovered ? '0 10px 15px -3px rgba(0, 0, 0, 0.4)' : 'none'
      }}
    >
      <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: '#27272a', display: 'inline-flex', borderRadius: '6px', border: '1px solid #3f3f46' }}>
        {icon}
      </div>
      <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.75rem', color: '#f8fafc' }}>{title}</h3>
      <p style={{ color: '#94a3b8', lineHeight: 1.6, fontSize: '0.95rem' }}>{description}</p>
    </div>
  );
};

export default LandingPage;

