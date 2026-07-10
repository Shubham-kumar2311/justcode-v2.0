import React from 'react';

interface PresenceIndicatorProps {
  state: 'online' | 'idle' | 'offline' | 'typing' | 'editing' | 'running' | 'submitting';
}

export const PresenceIndicator: React.FC<PresenceIndicatorProps> = ({ state }) => {
  const getProps = () => {
    switch (state) {
      case 'online': return { color: 'bg-green-500', label: 'Online' };
      case 'idle': return { color: 'bg-yellow-500', label: 'Idle' };
      case 'offline': return { color: 'bg-gray-500', label: 'Offline' };
      case 'typing': return { color: 'bg-blue-400', label: 'Typing' };
      case 'editing': return { color: 'bg-blue-500', label: 'Editing' };
      case 'running': return { color: 'bg-purple-500', label: 'Running' };
      case 'submitting': return { color: 'bg-red-500', label: 'Submitting' };
      default: return { color: 'bg-gray-500', label: 'Unknown' };
    }
  };

  const { color, label } = getProps();

  return (
    <div className="flex items-center gap-2">
      <span className={`w-2.5 h-2.5 rounded-full ${color}`} title={label}></span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
};
