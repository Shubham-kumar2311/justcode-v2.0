import { useMemo } from 'react';

export interface RoomPermissions {
  canEdit: boolean;
  canChat: boolean;
  canExecute: boolean;
  canSubmit: boolean;
  canChangeLanguage: boolean;
  canManageRoom: boolean;
  canFollowParticipant: boolean;
  canCreateSnapshot: boolean;
  canRestoreSnapshot: boolean;
}

export const useRoomPermissions = (room: any, role: string): RoomPermissions => {
  return useMemo(() => {
    if (!room || !room.settings || !role) {
      return {
        canEdit: false,
        canChat: false,
        canExecute: false,
        canSubmit: false,
        canChangeLanguage: false,
        canManageRoom: false,
        canFollowParticipant: false,
        canCreateSnapshot: false,
        canRestoreSnapshot: false,
      };
    }

    const { settings } = room;
    const isHost = role === 'host';
    const isSpectator = role === 'spectator';
    const isParticipantOrHost = role === 'participant' || role === 'host';

    return {
      canEdit: !isSpectator && !settings.freezeEditor,
      canChat: settings.allowChat && (!isSpectator || settings.spectatorCanChat),
      canExecute: settings.allowCodeExecution && !isSpectator,
      canSubmit: settings.allowSubmission && role === 'participant',
      canChangeLanguage: settings.allowLanguageChange || isHost,
      canManageRoom: isHost,
      canFollowParticipant: isSpectator,
      canCreateSnapshot: isHost && settings.enableSnapshots,
      canRestoreSnapshot: isHost && settings.enableSnapshots,
    };
  }, [room, role]);
};
