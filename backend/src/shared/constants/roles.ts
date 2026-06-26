import { Permission } from './permissions';

export type Role = 'user' | 'admin';

export const RolePermissions: Record<Role, Permission[]> = {
  user: [],
  admin: Object.values(Permission)
};
