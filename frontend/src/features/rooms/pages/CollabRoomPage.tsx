import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import { useRoomSocket } from '../hooks/useRoomSocket';
import { usePresence } from '../hooks/usePresence';
import { useRoomPermissions } from '../hooks/useRoomPermissions';
import { useAuth } from '../../../context/AuthContext';
import { RoomEditor } from '../components/RoomEditor';
import { RoomChat } from '../components/RoomChat';
import { ParticipantsList } from '../components/ParticipantsList';
import { InviteCodeCard } from '../components/InviteCodeCard';
import { RoomModeBadge } from '../components/RoomModeBadge';
import { RoomStatusBadge } from '../components/RoomStatusBadge';
import { useFollowParticipant } from '../hooks/useFollowParticipant';
import { useSnapshots } from '../hooks/useSnapshots';
import { roomSocket } from '../../../lib/roomSocket';
import { api } from '../../../lib/axios';
import { regenerateInvite, revokeInvite } from '../api/rooms.api';
import { toast } from 'react-hot-toast';
import { Play, Terminal as TerminalIcon, ChevronUp, ChevronDown, Camera, Check, Maximize2, Minimize2, GripHorizontal } from 'lucide-react';

export const CollabRoomPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { room, isLoading, error, refetch, joinRoom, leaveRoom } = useRoom(id!);
  const { isConnected } = useRoomSocket();
  const { participants, setParticipants } = usePresence(id!);
  const { followingUserId, follow, unfollow } = useFollowParticipant();
  const { createSnapshot } = useSnapshots(id!);

  const [hasJoined, setHasJoined] = useState(false);
  const [code, setCode] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executingUser, setExecutingUser] = useState<string | null>(null);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [activeTerminalTab, setActiveTerminalTab] = useState<'output' | 'stdin'>('output');
  const [customStdin, setCustomStdin] = useState('');
  const [snapshotSuccess, setSnapshotSuccess] = useState(false);
  const [terminalHeight, setTerminalHeight] = useState(200);
  const [isTerminalMaximized, setIsTerminalMaximized] = useState(false);

  const startResizing = useCallback((mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    const startY = mouseDownEvent.clientY;
    const startHeight = terminalHeight;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = startY - moveEvent.clientY;
      const newHeight = Math.min(Math.max(100, startHeight + deltaY), window.innerHeight * 0.75);
      setTerminalHeight(newHeight);
      setIsTerminalMaximized(false);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [terminalHeight]);

  useEffect(() => {
    if (!isConnected) {
      setHasJoined(false);
      return;
    }
    if (id && isConnected && !hasJoined && room) {
      setHasJoined(true);
      joinRoom(undefined, {
        onSuccess: (res: any) => {
          if (res?.participants && Array.isArray(res.participants)) {
            setParticipants(res.participants);
          }
        }
      });
    }
  }, [id, isConnected, hasJoined, joinRoom, room, setParticipants]);

  useEffect(() => {
    const handleExecStart = (data: any) => {
      setIsExecuting(true);
      setExecutingUser(data?.username || 'A participant');
      setTerminalOpen(true);
      setActiveTerminalTab('output');
      setExecutionResult(null);
    };

    const handleExecOutput = (data: any) => {
      setExecutionResult(data);
    };

    const handleExecFinished = (data: any) => {
      setIsExecuting(false);
      if (data?.result) {
        setExecutionResult(data.result);
      } else if (data) {
        setExecutionResult((prev: any) => ({ ...prev, ...data }));
      }
    };

    roomSocket.on('execution-start', handleExecStart);
    roomSocket.on('execution-output', handleExecOutput);
    roomSocket.on('execution-finished', handleExecFinished);

    return () => {
      roomSocket.off('execution-start', handleExecStart);
      roomSocket.off('execution-output', handleExecOutput);
      roomSocket.off('execution-finished', handleExecFinished);
    };
  }, []);

  const handleRunCode = useCallback(async () => {
    if (isExecuting || !room) return;
    setIsExecuting(true);
    setExecutingUser('You');
    setTerminalOpen(true);
    setActiveTerminalTab('output');
    setExecutionResult(null);

    if (isConnected) {
      roomSocket.emit('execution-start', {
        code,
        language: room.language,
        stdin: customStdin,
      });
      return;
    }

    try {
      const res = await api.post('/execution/run-freeform', {
        code,
        language: room.language,
        stdin: customStdin,
      });
      setExecutionResult(res.data);
    } catch (err: any) {
      setExecutionResult({
        verdict: 'Error',
        stderr: err?.response?.data?.message || err?.message || 'Execution failed',
        stdout: '',
        runtime: 0,
        memory: 0,
      });
    } finally {
      setIsExecuting(false);
    }
  }, [code, customStdin, isConnected, isExecuting, room]);

  const handleCreateSnapshot = useCallback(async () => {
    if (!room) return;
    await createSnapshot(code, room.language, `Snapshot ${new Date().toLocaleTimeString()}`);
    setSnapshotSuccess(true);
    setTimeout(() => setSnapshotSuccess(false), 2500);
  }, [code, createSnapshot, room]);

  const handleRegenerateInvite = useCallback(async () => {
    if (!room) return;
    try {
      await regenerateInvite(room._id);
      await refetch();
      toast.success('Invite code regenerated successfully');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to regenerate invite code');
    }
  }, [room, refetch]);

  const handleRevokeInvite = useCallback(async () => {
    if (!room) return;
    try {
      await revokeInvite(room._id);
      await refetch();
      toast.success('Invite code revoked and updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to revoke invite code');
    }
  }, [room, refetch]);

  const currentUserParticipant = participants.find(p => p.userId === user?._id);
  const permissions = useRoomPermissions(room, currentUserParticipant?.role || 'participant');

  if (isLoading) return <div className="p-8 text-center">Loading Room...</div>;
  if (error || !room) return <div className="p-8 text-center" style={{ color: 'var(--error)' }}>{error || 'Room not found'}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.5rem', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0 }}>{room.title}</h1>
          <RoomModeBadge mode={room.mode as any} />
          <RoomStatusBadge status={room.status as any} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-secondary" style={{ padding: '0.4rem 1rem' }} onClick={() => {
            leaveRoom();
            navigate('/rooms');
          }}>Leave Room</button>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left Sidebar */}
        <aside style={{ width: '280px', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', padding: '1rem', gap: '1rem', overflowY: 'auto', backgroundColor: 'rgba(0,0,0,0.01)' }}>
          <InviteCodeCard 
            inviteCode={room.inviteCode} 
            canManageRoom={permissions.canManageRoom}
            onRegenerate={handleRegenerateInvite}
            onRevoke={handleRevokeInvite}
          />
          <div style={{ flex: 1, minHeight: '200px' }}>
             <ParticipantsList 
                participants={participants} 
                canFollowParticipant={permissions.canFollowParticipant}
                onFollow={followingUserId ? unfollow : follow}
                followingUserId={followingUserId}
             />
          </div>
        </aside>

        {/* Center Editor & Execution Terminal */}
        <section style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1rem', overflow: 'hidden' }}>
           <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexShrink: 0 }}>
             <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
               Language: <span style={{ textTransform: 'capitalize', color: 'var(--text-primary)', fontWeight: 600 }}>{room.language}</span>
             </div>
             <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
               {permissions.canExecute && (
                 <button
                   className="btn btn-primary"
                   onClick={handleRunCode}
                   disabled={isExecuting}
                   style={{
                     padding: '0.35rem 0.9rem',
                     fontSize: '0.85rem',
                     display: 'flex',
                     alignItems: 'center',
                     gap: '0.4rem',
                     cursor: isExecuting ? 'wait' : 'pointer',
                   }}
                 >
                   <Play size={14} />
                   {isExecuting ? 'Running...' : 'Run Code'}
                 </button>
               )}
               {permissions.canCreateSnapshot && (
                 <button
                   className="btn btn-secondary"
                   onClick={handleCreateSnapshot}
                   style={{
                     padding: '0.35rem 0.9rem',
                     fontSize: '0.85rem',
                     display: 'flex',
                     alignItems: 'center',
                     gap: '0.4rem',
                   }}
                 >
                   {snapshotSuccess ? <Check size={14} color="var(--success)" /> : <Camera size={14} />}
                   {snapshotSuccess ? 'Saved' : 'Snapshot'}
                 </button>
               )}
             </div>
           </div>

           <div style={{ flex: 1, overflow: 'hidden', minHeight: '120px', display: 'flex', flexDirection: 'column' }}>
             <RoomEditor 
               roomId={room._id} 
               language={room.language} 
               isReadOnly={!permissions.canEdit}
               onCodeChange={setCode}
             />
           </div>

            {/* Execution Terminal Header / Split Bar */}
            <div style={{
              marginTop: '0.75rem',
              border: '1px solid var(--border-color)',
              borderRadius: terminalOpen ? '8px 8px 0 0' : '8px',
              backgroundColor: 'var(--bg-secondary)',
              overflow: 'hidden',
              flexShrink: 0,
            }}>
              {terminalOpen && (
                <div
                  onMouseDown={startResizing}
                  title="Drag up or down to resize Output panel"
                  style={{
                    height: '6px',
                    cursor: 'row-resize',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--border-color)',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-primary)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--border-color)'; }}
                >
                  <div style={{ width: '36px', height: '3px', borderRadius: '2px', background: 'rgba(255,255,255,0.3)' }} />
                </div>
              )}

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.5rem 1rem',
                borderBottom: terminalOpen ? '1px solid var(--border-color)' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <button
                    onClick={() => {
                      setTerminalOpen(true);
                      setActiveTerminalTab('output');
                    }}
                    style={{
                      background: activeTerminalTab === 'output' && terminalOpen ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                      border: activeTerminalTab === 'output' && terminalOpen ? '1px solid var(--accent-primary)' : '1px solid transparent',
                      borderRadius: '6px',
                      padding: '0.25rem 0.65rem',
                      color: activeTerminalTab === 'output' && terminalOpen ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      fontWeight: activeTerminalTab === 'output' && terminalOpen ? 600 : 500,
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      cursor: 'pointer',
                    }}
                  >
                    <TerminalIcon size={14} />
                    Output
                  </button>

                  <button
                    onClick={() => {
                      setTerminalOpen(true);
                      setActiveTerminalTab('stdin');
                    }}
                    style={{
                      background: activeTerminalTab === 'stdin' && terminalOpen ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                      border: activeTerminalTab === 'stdin' && terminalOpen ? '1px solid var(--accent-primary)' : '1px solid transparent',
                      borderRadius: '6px',
                      padding: '0.25rem 0.65rem',
                      color: activeTerminalTab === 'stdin' && terminalOpen ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      fontWeight: activeTerminalTab === 'stdin' && terminalOpen ? 600 : 500,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                    }}
                  >
                    Custom Input (Stdin)
                    {customStdin.trim() && <span style={{ marginLeft: '0.35rem', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'inline-block' }} />}
                  </button>

                  {isExecuting && executingUser && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span className="animate-spin" style={{ display: 'inline-block', width: '10px', height: '10px', border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%' }} />
                      {executingUser} is running code...
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {terminalOpen && (
                    <button
                      onClick={() => setIsTerminalMaximized(!isTerminalMaximized)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0.25rem',
                        borderRadius: '4px',
                      }}
                      title={isTerminalMaximized ? 'Restore Default Height' : 'Maximize Terminal Height'}
                    >
                      {isTerminalMaximized ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                    </button>
                  )}

                  <button
                    onClick={() => setTerminalOpen(!terminalOpen)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '0.2rem',
                    }}
                    title={terminalOpen ? 'Collapse Terminal' : 'Expand Terminal'}
                  >
                    {terminalOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                  </button>
                </div>
              </div>

              {/* Terminal Drawer Body */}
              {terminalOpen && (
                <div style={{
                  height: isTerminalMaximized ? '65vh' : `${terminalHeight}px`,
                  backgroundColor: 'var(--bg-primary)',
                  padding: '0.75rem 1rem',
                  overflowY: 'auto',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.85rem',
                }}>
                 {activeTerminalTab === 'stdin' ? (
                   <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                     <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                       Provide custom standard input (stdin) for your program:
                     </label>
                     <textarea
                       value={customStdin}
                       onChange={(e) => setCustomStdin(e.target.value)}
                       placeholder="Enter input text here..."
                       style={{
                         flex: 1,
                         width: '100%',
                         background: 'var(--bg-secondary)',
                         color: 'var(--text-primary)',
                         border: '1px solid var(--border-color)',
                         borderRadius: '6px',
                         padding: '0.5rem',
                         fontFamily: 'var(--font-mono)',
                         fontSize: '0.85rem',
                         resize: 'none',
                       }}
                     />
                   </div>
                 ) : isExecuting ? (
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', padding: '1rem 0' }}>
                     <span className="animate-spin" style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', borderRadius: '50%' }} />
                     Executing code inside secure sandbox...
                   </div>
                 ) : executionResult ? (
                   <div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.6rem' }}>
                       <span style={{
                         fontWeight: 700,
                         color: executionResult.verdict === 'Success' || executionResult.verdict === 'Accepted' || executionResult.statusId === 3
                           ? 'var(--success)'
                           : 'var(--error)',
                       }}>
                         {executionResult.verdict || executionResult.statusDescription || 'Completed'}
                       </span>
                       {executionResult.runtime !== undefined && (
                         <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                           Runtime: <strong>{executionResult.runtime} ms</strong>
                         </span>
                       )}
                       {executionResult.memory !== undefined && (
                         <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                           Memory: <strong>{(executionResult.memory / 1024).toFixed(2)} MB</strong>
                         </span>
                       )}
                     </div>

                     {executionResult.stdout && (
                       <div style={{ marginBottom: '0.75rem' }}>
                         <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem', fontWeight: 600 }}>Stdout</div>
                         <pre style={{ margin: 0, padding: '0.6rem', background: 'var(--bg-secondary)', borderRadius: '6px', border: '1px solid var(--border-color)', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>
                           {executionResult.stdout}
                         </pre>
                       </div>
                     )}

                     {(executionResult.stderr || executionResult.compileOutput) && (
                       <div>
                         <div style={{ fontSize: '0.75rem', color: 'var(--error)', textTransform: 'uppercase', marginBottom: '0.25rem', fontWeight: 600 }}>Stderr / Compile Output</div>
                         <pre style={{ margin: 0, padding: '0.6rem', background: 'rgba(239, 68, 68, 0.08)', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.25)', whiteSpace: 'pre-wrap', color: 'var(--error)' }}>
                           {executionResult.stderr || executionResult.compileOutput}
                         </pre>
                       </div>
                     )}

                     {!executionResult.stdout && !executionResult.stderr && !executionResult.compileOutput && (
                       <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Program executed with no output.</div>
                     )}
                   </div>
                 ) : (
                   <div style={{ color: 'var(--text-muted)', padding: '0.5rem 0' }}>
                     Click "Run Code" to compile and execute the code in this room.
                   </div>
                 )}
               </div>
             )}
           </div>
        </section>

        {/* Right Sidebar */}
        <aside style={{ width: '320px', borderLeft: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.01)' }}>
           <RoomChat roomId={room._id} canChat={permissions.canChat} />
        </aside>
      </main>
    </div>
  );
};

